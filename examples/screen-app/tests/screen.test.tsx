import { inflateSync } from "zlib";
import { type App, expect, open, test } from "nsh/test";

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };
const BLACK = 15;
const WHITE = 240;

async function pixel(app: App, png: Uint8Array, id: string) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const width = view.getUint32(16);
  const sample = png[24] / 8;
  const step = CHANNELS[png[25]] * sample;
  const scale = width / app.layout("id:root")!.width;
  const frame = app.layout(id)!;
  const x = Math.round((frame.x + frame.width / 2) * scale);
  const y = Math.round((frame.y + frame.height / 2) * scale);
  const parts: Uint8Array[] = [];
  for (let at = 8; at < png.length; at += 12 + view.getUint32(at)) {
    if (String.fromCharCode(...png.subarray(at + 4, at + 8)) !== "IDAT") continue;
    parts.push(png.subarray(at + 8, at + 8 + view.getUint32(at)));
  }
  const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((at, part) => (joined.set(part, at), at + part.length), 0);
  const raw = new Uint8Array(inflateSync(joined));
  const stride = width * step;
  let above = new Uint8Array(stride);
  for (let row = 0; row <= y; row++) {
    if (row % 24 === 23) await app.wait(0);
    const filter = raw[row * (stride + 1)];
    const line = raw.slice(row * (stride + 1) + 1, (row + 1) * (stride + 1));
    for (let i = 0; i < stride && filter !== 0; i++) {
      const a = i >= step ? line[i - step] : 0;
      const b = above[i];
      const c = i >= step ? above[i - step] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      line[i] += filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : paeth;
    }
    above = line;
  }
  return above[x * step];
}

async function shade(app: App, id: string) {
  return pixel(app, await app.screenshot(), id);
}

async function film(app: App, id: string, milliseconds: number) {
  const shots: Uint8Array[] = [];
  const end = Date.now() + milliseconds;
  do {
    shots.push(await app.screenshot());
  } while (Date.now() < end);
  const shades: number[] = [];
  for (const shot of shots) shades.push(await pixel(app, shot, id));
  return shades;
}

function expectFramesBetween(shades: number[]) {
  if (!shades.some((value) => value > BLACK && value < WHITE)) {
    throw new Error("no frame between white and black was drawn: " + shades.join(" "));
  }
}

async function opened() {
  const app = await open("../App.tsx", { reducedMotion: false });
  await app.waitFor("id:fade");
  await app.wait(1000);
  return app;
}

test("the entrance and the exit are drawn frame by frame", async () => {
  const app = await opened();
  expect(await shade(app, "id:faded-slot")).toBeGreaterThan(WHITE);
  await app.press("id:fade");
  expectFramesBetween(await film(app, "id:faded-slot", 2500));
  await app.wait(1000);
  expect(await shade(app, "id:faded-slot")).toBeLessThan(BLACK);
  await app.press("id:fade");
  expectFramesBetween(await film(app, "id:faded-slot", 1500));
  await app.waitFor("id:faded", { state: "gone" });
  await app.wait(500);
  expect(await shade(app, "id:faded-slot")).toBeGreaterThan(WHITE);
}, 180_000);

test("appear draws the entrance of the first render", async () => {
  const app = await opened();
  await app.press("id:appear");
  expectFramesBetween(await film(app, "id:appeared-slot", 2500));
  await app.wait(1000);
  expect(await shade(app, "id:appeared-slot")).toBeLessThan(BLACK);
}, 180_000);

test("a keyframe exit is drawn frame by frame", async () => {
  const app = await opened();
  expect(await shade(app, "id:pinged-slot")).toBeLessThan(BLACK);
  await app.press("id:ping");
  expectFramesBetween(await film(app, "id:pinged-slot", 1500));
  await app.waitFor("id:pinged", { state: "gone" });
  await app.wait(500);
  expect(await shade(app, "id:pinged-slot")).toBeGreaterThan(WHITE);
}, 180_000);
