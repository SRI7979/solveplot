import { test } from "node:test";
import assert from "node:assert/strict";
import { followStudy, restoreTests } from "../src/lib/study-sync";

test("the practice test catalog and simultaneous subscribers share study reads", async t => {
  const id = "9c7bffdf-d29e-4112-8bb0-ce1a34ee64ed";
  Object.assign(globalThis, {window:new EventTarget(), document:new EventTarget(), sessionStorage:{}, localStorage:{}});
  t.after(() => {
    for (const key of ["window", "document", "sessionStorage", "localStorage"]) Reflect.deleteProperty(globalThis, key);
  });
  const reads: RequestInit[] = [];
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    reads.push(init);
    return Response.json([]);
  });
  await restoreTests(id);
  const catalog = followStudy("user:" + id, false);
  t.after(() => catalog?.());
  assert.equal(reads.length, 1);
  assert.equal(reads[0].cache, "no-store");
  assert.equal(new Headers(reads[0].headers).get("x-solveplot-account"), id);
  const first = followStudy("user:" + id);
  const second = followStudy("user:" + id);
  t.after(() => { first?.(); second?.(); });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads.length, 2);
});
