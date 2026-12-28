import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleSync } from "../src/lib/visible-sync";

test("background reads pause when idle or hidden and coalesce browser wake events", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: 1 });
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  Object.assign(globalThis, { window: win, document: doc });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  const tick = async (ms: number) => {
    t.mock.timers.tick(ms);
    await Promise.resolve();
    await Promise.resolve();
  };
  let calls = 0;
  const stop = visibleSync(async () => { calls++; }, 60_000);
  await tick(60_000);
  assert.equal(calls, 1);
  await tick(60_000);
  await tick(60_000);
  await tick(600_000);
  assert.equal(calls, 2);
  doc.dispatchEvent(new Event("keydown"));
  assert.equal(calls, 3);
  doc.hidden = true;
  await tick(60_000);
  assert.equal(calls, 3);
  doc.hidden = false;
  doc.dispatchEvent(new Event("visibilitychange"));
  win.dispatchEvent(new Event("focus"));
  assert.equal(calls, 4);
  await tick(3000);
  win.dispatchEvent(new Event("focus"));
  await tick(3000);
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(calls, 4);
  win.dispatchEvent(new Event("online"));
  assert.equal(calls, 5);
  stop();
  await tick(60_000);
  win.dispatchEvent(new Event("online"));
  assert.equal(calls, 5);
});
