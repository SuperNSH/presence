import { type App, expect, open, test } from "nsh/test";
import { channel, FULL, GREEN, isBetween, RED, shade, WHITE } from "./pixels";

async function film(app: App, id: string, index: number, milliseconds: number) {
  const shots: Uint8Array[] = [];
  const end = Date.now() + milliseconds;
  do {
    shots.push(await app.screenshot());
  } while (Date.now() < end);
  const shades: number[] = [];
  for (const shot of shots) shades.push(await channel(app, shot, id, index));
  return shades;
}

function expectFramesBetween(shades: number[]) {
  if (!shades.some(isBetween)) {
    throw new Error("no frame between the start and the end was drawn: " + shades.join(" "));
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
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
  await app.press("id:fade");
  expectFramesBetween(await film(app, "id:faded-slot", GREEN, 2500));
  await app.wait(1000);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeLessThan(FULL);
  await app.press("id:fade");
  expectFramesBetween(await film(app, "id:faded-slot", GREEN, 1500));
  await app.waitFor("id:faded", { state: "gone" });
  await app.wait(500);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
}, 180_000);

test("appear draws the entrance of the first render", async () => {
  const app = await opened();
  await app.press("id:appear");
  expectFramesBetween(await film(app, "id:appeared-slot", GREEN, 2500));
  await app.wait(1000);
  expect(await shade(app, "id:appeared-slot", GREEN)).toBeLessThan(FULL);
}, 180_000);

test("a keyframe exit is drawn frame by frame", async () => {
  const app = await opened();
  expect(await shade(app, "id:pinged-slot", RED)).toBeLessThan(FULL);
  await app.press("id:ping");
  expectFramesBetween(await film(app, "id:pinged-slot", RED, 1500));
  await app.waitFor("id:pinged", { state: "gone" });
  await app.wait(500);
  expect(await shade(app, "id:pinged-slot", RED)).toBeGreaterThan(WHITE);
}, 180_000);
