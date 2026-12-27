import { type App, expect, open, test } from "nsh/test";
import { FULL, GREEN, isBetween, RED, shade, WHITE } from "./pixels";

async function held() {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:fade");
  app.clock!.pause();
  return app;
}

async function expectBetween(app: App, id: string, index: number) {
  const value = await shade(app, id, index);
  if (!isBetween(value)) throw new Error("expected a frame between the start and the end, got " + value);
}

async function advance(app: App, milliseconds: number) {
  await app.clock!.runFor(100);
  // why: the platform applies what a timer changed after runFor returns, and starts its transition where the held clock then stands.
  await app.wait(300);
  await app.clock!.runFor(milliseconds - 100);
}

test("the entrance and the exit are drawn frame by frame", async () => {
  const app = await held();
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
  await app.press("id:fade");
  await advance(app, 800);
  await expectBetween(app, "id:faded-slot", GREEN);
  await app.clock!.runFor(2000);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeLessThan(FULL);
  await app.press("id:fade");
  await advance(app, 800);
  await expectBetween(app, "id:faded-slot", GREEN);
  expect(app.shows("id:faded")).toBe(true);
  await app.clock!.runFor(2000);
  expect(app.shows("id:faded")).toBe(false);
  expect(await shade(app, "id:faded-slot", GREEN)).toBeGreaterThan(WHITE);
}, 180_000);

test("appear draws the entrance of the first render", async () => {
  const app = await held();
  await app.press("id:appear");
  await advance(app, 800);
  await expectBetween(app, "id:appeared-slot", GREEN);
  await app.clock!.runFor(2000);
  expect(await shade(app, "id:appeared-slot", GREEN)).toBeLessThan(FULL);
}, 180_000);

test("a keyframe exit is drawn frame by frame", async () => {
  const app = await held();
  expect(await shade(app, "id:pinged-slot", RED)).toBeLessThan(FULL);
  await app.press("id:ping");
  await advance(app, 500);
  await expectBetween(app, "id:pinged-slot", RED);
  expect(app.shows("id:pinged")).toBe(true);
  await app.clock!.runFor(2000);
  expect(app.shows("id:pinged")).toBe(false);
  expect(await shade(app, "id:pinged-slot", RED)).toBeGreaterThan(WHITE);
}, 180_000);
