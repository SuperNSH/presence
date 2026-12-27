import { expect, open, test } from "nsh/test";

test("play every animation while the screen is filmed", async () => {
  const app = await open("../App.tsx", { reducedMotion: false });
  await app.waitFor("id:fade");
  await app.wait(3000);
  await app.press("id:fade");
  await app.wait(2500);
  await app.press("id:fade");
  await app.wait(2500);
  expect(app.shows("id:faded")).toBe(false);
  await app.press("id:appear");
  await app.wait(2500);
  await app.press("id:ping");
  await app.wait(2500);
  expect(app.shows("id:pinged")).toBe(false);
}, 180_000);
