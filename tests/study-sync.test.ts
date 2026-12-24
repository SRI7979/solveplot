import assert from "node:assert/strict";
import { test } from "node:test";
import { reconcile } from "../src/lib/study-sync";

test("vocabulary changes from separate devices survive plus local removals", () => {
  assert.deepEqual(
    reconcile("words", { a: 1, b: 1 }, { a: 2 }, { a: 1, b: 1, c: 3 }),
    { a: 2, c: 3 },
  );
  assert.deepEqual(reconcile("vocab-set", ["a"], [], ["a", "b"]), ["b"]);
});
test("initial import retains the cloud attempt and separate local lessons", () => {
  assert.deepEqual(
    reconcile("english-lessons", undefined, { a: 1, b: 1 }, { a: 2 }),
    { a: 2, b: 1 },
  );
});
test("two completed planner tasks survive concurrent saves", () => {
  const settings = { goal: 1400 },
    plan = { settings, start: "2026-12-24", done: [] };
  assert.deepEqual(
    reconcile(
      "x:plan",
      plan,
      { ...plan, done: ["a"] },
      { ...plan, done: ["b"] },
    ),
    { ...plan, done: ["a", "b"] },
  );
});
test("a second browser cannot reopen a finished test with a stale answer", () => {
  const name = "solveplot:dec-2026:v1:x:mixed",
    base = { deadline: 99, answers: {}, finished: false };
  const submitted = { ...base, finished: true };
  assert.deepEqual(
    reconcile(name, base, { ...base, answers: { a: 1 } }, submitted),
    submitted,
  );
  assert.deepEqual(
    reconcile(
      name,
      base,
      { ...base, answers: { a: 1 } },
      { ...base, answers: { b: 2 } },
    ),
    { ...base, answers: { a: 1, b: 2 } },
  );
});
