import { type App, expect, open, test } from "nsh/test";

async function paused(options: { reducedMotion?: boolean } = {}) {
  const app = await open("../App.tsx", { clock: {}, ...options });
  await app.waitFor("id:enter");
  app.clock!.pause();
  return app;
}

const opacity = (app: App, id: string) => app.viewStyle("id:" + id)?.effectiveOpacity;

test("a child enters from its starting style on the first frame", async () => {
  const app = await paused();
  await app.press("id:enter");
  expect(opacity(app, "entering")).toBe(0);
  await app.clock!.runFor(16);
  expect(opacity(app, "entering")).toBe(1);
});

test("appear animates the first render", async () => {
  const app = await paused();
  await app.press("id:appear");
  expect(opacity(app, "appears")).toBe(0);
  expect(opacity(app, "stays")).toBe(1);
  await app.clock!.runFor(16);
  expect(opacity(app, "appears")).toBe(1);
});

test("reduced motion skips the entrance", async () => {
  const app = await paused({ reducedMotion: true });
  await app.press("id:enter");
  expect(opacity(app, "entering")).toBe(1);
});
