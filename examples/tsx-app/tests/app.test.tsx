import { type App, expect, open, test } from "nsh/test";

function hold(app: App) {
  try {
    app.clock!.pause();
  } catch (error) {
    if (!String(error).includes("`clock.pause` is unsupported here")) throw error;
  }
}

test("the child shows at once on the first render", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:card");
  expect(app.count("id:card")).toBe(1);
});

test("the exit waits for the transition, unmounts and reports once", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:card");
  hold(app);
  await app.press("id:toggle");
  await app.clock?.runFor(100);
  expect(app.shows("id:card")).toBe(true);
  expect(app.texts()).toContain("exits 0");
  await app.clock?.runFor(1000);
  await app.waitFor("id:card", { state: "gone" });
  await app.waitFor("text:exits 1");
  await app.clock?.runFor(1000);
  expect(app.texts()).not.toContain("exits 2");
});

test("the exit waits for a keyframe animation, unmounts and reports once", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:keyed");
  hold(app);
  await app.press("id:keyed-toggle");
  await app.clock?.runFor(100);
  expect(app.shows("id:keyed")).toBe(true);
  expect(app.texts()).toContain("keyed exits 0");
  await app.clock?.runFor(1000);
  await app.waitFor("id:keyed", { state: "gone" });
  await app.waitFor("text:keyed exits 1");
  await app.clock?.runFor(1000);
  expect(app.texts()).not.toContain("keyed exits 2");
});

test("an exit with an endless animation ends at once", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:endless");
  await app.press("id:endless-toggle");
  await app.waitFor("id:endless", { state: "gone", timeout: 500 });
});

test("showing again during the exit keeps the child and reports nothing", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:card");
  hold(app);
  await app.press("id:toggle");
  await app.clock?.runFor(100);
  await app.press("id:toggle");
  await app.clock?.runFor(1000);
  expect(app.shows("id:card")).toBe(true);
  expect(app.texts()).toContain("exits 0");
});

test("an exit without an ending style ends at once", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:plain");
  await app.press("id:plain-toggle");
  await app.waitFor("id:plain", { state: "gone", timeout: 500 });
});

test("a parent unmounted during the exit reports nothing", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: false });
  await app.waitFor("id:held");
  hold(app);
  await app.press("id:held-hide");
  await app.clock?.runFor(100);
  await app.press("id:held-drop");
  await app.clock?.runFor(1000);
  expect(app.texts()).toContain("held exits 0");
  expect(app.shows("id:held")).toBe(false);
});

test("reduced motion removes the child at once", async () => {
  const app = await open("../App.tsx", { clock: {}, reducedMotion: true });
  await app.waitFor("id:card");
  await app.press("id:toggle");
  await app.waitFor("id:card", { state: "gone", timeout: 500 });
  await app.waitFor("text:exits 1");
});
