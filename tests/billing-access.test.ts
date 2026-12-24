import assert from "node:assert/strict";
import { test } from "node:test";
import { planAccess } from "../src/lib/billing/access";

test("Only current verified plans include paid features, while preview stays open", () => {
  for (const plan of ["plus", "monthly", "sat"] as const) {
    for (const state of [
      "paid",
      "ending",
      "pending",
      "closed",
      "attention",
      "processing",
      "error",
      "review",
    ]) {
      const access = planAccess({ plan, state, until: 101 }, 100);
      const paid = state === "paid" || state === "ending";
      assert.equal(access.plan, paid ? plan : "free");
      assert.equal(access.included.analysis, paid);
      assert.equal(access.included.advancedPlanner, paid);
      assert.equal(access.included.lessonsPerSection, paid ? "all" : "first");
      assert.equal(access.included.higherLimits, paid);
      assert.equal(access.included.topTutorModel, paid);
      const pro = paid && plan !== "plus";
      assert.equal(access.included.printableSheets, pro);
      assert.equal(access.included.allowance.solves, pro ? 100 : paid ? 35 : 1);
      assert.equal(access.included.allowance.replies, pro ? null : paid ? 100 : 3);
      assert.equal(access.included.allowance.advanced, pro ? 100 : paid ? 10 : 0);
      assert.deepEqual(access.available, planAccess().available);
      assert.equal(planAccess({ plan, state, until: 101 }, 101).plan, "free");
    }
  }
});

import { tutorCooldown } from "../src/lib/billing/preview";
test("Pro pacing releases a slot exactly one minute after a message", () => {
  const history = Array.from({ length: 10 }, (_, i) => i * 2000);
  assert.equal(tutorCooldown(history.slice(1), 18000), 0);
  assert.equal(tutorCooldown(history, 18000), 42000);
  assert.equal(tutorCooldown(history, 59999), 1);
  assert.equal(tutorCooldown(history, 60000), 0);
  assert.equal(tutorCooldown([...history, 60000], 60000), 2000);
});

test("verified account plans expose every gate separately from free preview availability", () => {
  for (const plan of ["plus", "monthly", "sat"] as const) {
    const current = planAccess({ plan, state: "ending", until: 101 }, 100);
    assert.equal(current.features.rush, true);
    assert.equal(current.features.finals, true);
    assert.equal(current.features.sets, plan !== "plus");
    assert.equal(current.features.sheets, plan !== "plus");
    const expired = planAccess({ plan, state: "ending", until: 101 }, 101);
    assert.ok(Object.values(expired.features).every((value) => !value));
    assert.deepEqual(current.available, expired.available);
  }
});
