import functools
import http.server
import os
import signal
import struct
import subprocess
import sys
import tempfile
import threading
import time
import zlib
from pathlib import Path

STEP = 4
WIDTH, HEIGHT = 360, 780
ENOUGH = 150
COLORS = ["red", "half red", "magenta", "half magenta", "blue", "half blue"]


def android(command, video):
    subprocess.run(command)
    subprocess.run(["adb", "shell", "input", "keyevent", "KEYCODE_HOME"], check=True, timeout=30)
    record = ["adb", "shell", "screenrecord", "--size", "540x960", "--bit-rate", "8000000", "/sdcard/film.mp4"]
    recorder = subprocess.Popen(record)
    time.sleep(3)
    result = subprocess.run(command)
    time.sleep(2)
    subprocess.run(["adb", "shell", "pkill", "-2", "screenrecord"], check=True, timeout=30)
    recorder.wait(timeout=60)
    subprocess.run(["adb", "pull", "/sdcard/film.mp4", str(video)], check=True, timeout=60)
    subprocess.run(["adb", "shell", "rm", "/sdcard/film.mp4"], check=True, timeout=30)
    return result.returncode


def ios(command, video):
    device = os.environ.get("SIM_UDID", "booted")
    record = ["xcrun", "simctl", "io", device, "recordVideo", "--codec=h264", "--force", str(video)]
    recorder = subprocess.Popen(record)
    time.sleep(5)
    result = subprocess.run(command)
    time.sleep(2)
    recorder.send_signal(signal.SIGINT)
    recorder.wait(timeout=120)
    return result.returncode


def decode(video):
    command = ["ffmpeg", "-loglevel", "error", "-i", str(video)]
    command += ["-vf", f"fps=20,scale={WIDTH}:{HEIGHT}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    length = WIDTH * HEIGHT * 3
    with subprocess.Popen(command, stdout=subprocess.PIPE) as decoder:
        while len(frame := decoder.stdout.read(length)) == length:
            yield sample(frame)
    if decoder.returncode:
        raise RuntimeError(f"ffmpeg could not read the recording: exit {decoder.returncode}")


def sample(frame):
    for y in range(0, HEIGHT, STEP):
        for x in range(0, WIDTH, STEP):
            at = (y * WIDTH + x) * 3
            yield frame[at], frame[at + 1], frame[at + 2]


def paeth(left, up, corner):
    guess = left + up - corner
    to_left, to_up, to_corner = abs(guess - left), abs(guess - up), abs(guess - corner)
    if to_left <= to_up and to_left <= to_corner:
        return left
    return up if to_up <= to_corner else corner


def png(data):
    width, height, depth, color = struct.unpack_from(">IIBB", data, 16)
    if depth != 8 or color not in (2, 6):
        raise ValueError(f"unexpected PNG of depth {depth} and color type {color}")
    size = 3 if color == 2 else 4
    parts = []
    at = 8
    while at < len(data):
        length = struct.unpack_from(">I", data, at)[0]
        if data[at + 4:at + 8] == b"IDAT":
            parts.append(data[at + 8:at + 8 + length])
        at += length + 12
    raw = zlib.decompress(b"".join(parts))
    stride = width * size
    above = bytearray(stride)
    for y in range(height):
        kind = raw[y * (stride + 1)]
        line = bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        if kind:
            for i in range(stride):
                left = line[i - size] if i >= size else 0
                corner = above[i - size] if i >= size else 0
                add = (left, above[i], (left + above[i]) // 2, paeth(left, above[i], corner))[kind - 1]
                line[i] = (line[i] + add) & 255
        if y % STEP == 0:
            for x in range(0, width, STEP):
                yield tuple(line[x * size:x * size + 3])
        above = line


def between(value):
    return 80 < value < 225


def classify(pixels):
    counts = dict.fromkeys(["white", *COLORS], 0)
    total = 0
    for r, g, b in pixels:
        total += 1
        if r > 245 and g > 245 and b > 245:
            counts["white"] += 1
        elif r > 200 and between(g) and between(b) and r - g > 30:
            counts["half red"] += 1
        elif r > 180 and g < 70 and b < 70:
            counts["red"] += 1
        elif r > 200 and b > 225 and between(g):
            counts["half magenta"] += 1
        elif r > 180 and b > 180 and g < 70:
            counts["magenta"] += 1
        elif b > 225 and between(r) and between(g) and b - r > 30:
            counts["half blue"] += 1
        elif b > 180 and r < 70 and g < 70:
            counts["blue"] += 1
    return counts if counts["white"] > total * 0.6 else None


def seen(frames, name):
    return [index for index, counts in enumerate(frames) if counts[name] >= ENOUGH]


def missing(frames):
    red, half_red = seen(frames, "red"), seen(frames, "half red")
    if not red:
        yield "the faded box was never fully drawn"
    elif not any(index < red[0] for index in half_red):
        yield "no frame of the entrance was drawn"
    elif not any(index > red[-1] for index in half_red):
        yield "no frame of the exit was drawn"
    magenta, half_magenta = seen(frames, "magenta"), seen(frames, "half magenta")
    if not magenta:
        yield "the appearing box was never fully drawn"
    elif not any(index < magenta[0] for index in half_magenta):
        yield "no frame of the first render's entrance was drawn"
    blue, half_blue = seen(frames, "blue"), seen(frames, "half blue")
    if not blue:
        yield "the keyframe box was never fully drawn"
    elif not any(index > blue[0] for index in half_blue):
        yield "no frame of the keyframe exit was drawn"


def report(frames):
    for name in COLORS:
        print(f"{name}: frames {seen(frames, name)}")
    print(f"{len(frames)} frames of the app were filmed")
    problems = list(missing(frames))
    for problem in problems:
        print(problem)
    return bool(problems)


def classified(frames):
    return [counts for counts in map(classify, frames) if counts]


def film(record, command):
    with tempfile.TemporaryDirectory() as folder:
        video = Path(folder) / "film.mp4"
        failed = record(command, video)
        return report(classified(decode(video))) or failed


def web(site):
    from playwright.sync_api import sync_playwright

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=site)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    shots = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 400, "height": 500}, reduced_motion="no-preference")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_role("button", name="fade", exact=True).wait_for()
        for name in [None, "fade", "fade", "appear", "ping"]:
            if name:
                page.get_by_role("button", name=name, exact=True).click()
            end = time.monotonic() + 2.5
            while time.monotonic() < end:
                shots.append(page.screenshot(clip={"x": 0, "y": 60, "width": 380, "height": 200}))
        browser.close()
    server.shutdown()
    return report(classified(map(png, shots)))


def main():
    target = sys.argv[1]
    if target == "web":
        sys.exit(web(sys.argv[2]))
    sys.exit(film({"android": android, "ios": ios}[target], sys.argv[2:]))


main()
