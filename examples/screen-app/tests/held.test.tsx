import { type App, expect, open, test } from "nsh/test";
import { FULL, GREEN, isBetween, RED, shade, WHITE } from "./pixels";

async function held() {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:fade");
  app.clock!.pause();
  return app;
}

async function expectBetween(app: App, id: string, index: number) {
  let value = await shade(app, id, index);
  // why: the platform starts its transition some time after the timer that caused it, later on a slow machine.
  for (let step = 0; step < 40 && !isBetween(value); step++) {
    await app.clock!.runFor(100);
    await app.wait(100);
    value = await shade(app, id, index);
  }
  if (!isBetween(value)) throw new Error("expected a frame between the start and the end, got " + value);
}

test("the entrance and the exit are drawn frame by frame", async () => {
  const app = await held();
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
  await app.press("id:fade");
  await expectBetween(app, "id:faded-slot", GREEN);
  await app.clock!.runFor(2000);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeLessThan(FULL);
  await app.press("id:fade");
  await expectBetween(app, "id:faded-slot", GREEN);
  expect(app.shows("id:faded")).toBe(true);
  await app.clock!.runFor(2000);
  expect(app.shows("id:faded")).toBe(false);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
}, 180_000);

test("appear draws the entrance of the first render", async () => {
  const app = await held();
  await app.press("id:appear");
  await expectBetween(app, "id:appeared-slot", GREEN);
  await app.clock!.runFor(2000);
  expect(await shade(app, "id:appeared-slot", GREEN)).toBeLessThan(FULL);
}, 180_000);

test("a keyframe exit is drawn frame by frame", async () => {
  const app = await held();
  expect(await shade(app, "id:pinged-slot", RED)).toBeLessThan(FULL);
  await app.press("id:ping");
  await expectBetween(app, "id:pinged-slot", RED);
  expect(app.shows("id:pinged")).toBe(true);
  await app.clock!.runFor(2000);
  expect(app.shows("id:pinged")).toBe(false);
  expect(await shade(app, "id:pinged-slot", RED)).toBeGreaterThan(WHITE);
}, 180_000);
