import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path

STEP = 8
ENOUGH = 150


def android():
    data = subprocess.run(["adb", "exec-out", "screencap"], capture_output=True, check=True, timeout=30).stdout
    width, height = struct.unpack_from("<II", data)
    start = len(data) - width * height * 4
    if start not in (12, 16):
        raise ValueError(f"unexpected screencap header of {start} bytes")
    for y in range(0, height, STEP):
        for x in range(0, width, STEP):
            at = start + (y * width + x) * 4
            yield data[at], data[at + 1], data[at + 2]


def ios():
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "shot.bmp"
        command = ["xcrun", "simctl", "io", "booted", "screenshot", "--type=bmp", str(path)]
        subprocess.run(command, capture_output=True, check=True, timeout=30)
        data = path.read_bytes()
    start = struct.unpack_from("<I", data, 10)[0]
    width, height = struct.unpack_from("<ii", data, 18)
    depth = struct.unpack_from("<H", data, 28)[0] // 8
    compression = struct.unpack_from("<I", data, 30)[0]
    order = (2, 1, 0)
    if compression == 3:
        order = tuple((mask & -mask).bit_length() // 8 for mask in struct.unpack_from("<III", data, 54))
    stride = (width * depth + 3) // 4 * 4
    for y in range(0, abs(height), STEP):
        for x in range(0, width, STEP):
            at = start + y * stride + x * depth
            yield data[at + order[0]], data[at + order[1]], data[at + order[2]]


def between(value):
    return 80 < value < 225


def classify(pixels):
    counts = dict.fromkeys(["white", "red", "half red", "magenta", "half magenta", "blue", "half blue"], 0)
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


def main():
    capture = {"android": android, "ios": ios}[sys.argv[1]]
    test = subprocess.Popen(sys.argv[2:])
    frames = []
    failure = None
    while test.poll() is None:
        try:
            counts = classify(capture())
        except (subprocess.SubprocessError, OSError, ValueError, struct.error) as error:
            failure = error
            time.sleep(1)
            continue
        if counts:
            frames.append(counts)
    problems = list(missing(frames))
    for name in ["red", "half red", "magenta", "half magenta", "blue", "half blue"]:
        print(f"{name}: frames {seen(frames, name)}")
    print(f"{len(frames)} frames of the app were filmed")
    for problem in problems:
        print(problem)
    if problems and failure:
        print(f"the last capture error: {failure}")
    sys.exit(test.returncode or bool(problems))


main()
