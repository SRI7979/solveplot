import { test } from "node:test";
import assert from "node:assert/strict";
import { planAccess } from "../src/lib/billing/access";
import { activeGrant, effectivePlan } from "../src/lib/billing/grants";

const now = new Date("2027-03-15T03:59:59Z");
const next = new Date("2027-03-15T04:00:00Z");
const plus = { plan: "plus", state: "paid", until: next.getTime() / 1000 + 1000 } as const;
const grant = { plan: "sat", date: "2027-03-14" } as const;
test("A grant expires at Eastern midnight and falls back to the subscription", () => {
  const access = effectivePlan(plus, grant, now);
  assert.equal(planAccess(access, now.getTime() / 1000).plan, "sat");
  assert.equal(access?.until, next.getTime() / 1000);
  assert.equal(effectivePlan(plus, grant, next), plus);
  assert.equal(effectivePlan(plus, null, now), plus);
  assert.equal(planAccess(effectivePlan(null, grant, next)).plan, "free");
});
test("Permanent grants honor plan limits without downgrading paid access", () => {
  for (const plan of ["plus", "monthly", "sat"] as const) {
    const result = planAccess(effectivePlan(null, { plan, date: null }));
    assert.equal(result.plan, plan);
    assert.equal(result.included.allowance.solves, plan === "plus" ? 35 : 100);
    assert.equal(result.features.sheets, plan !== "plus");
  }
  const paid = { ...plus, plan: "monthly" } as const;
  assert.equal(effectivePlan(paid, { plan: "plus", date: null }, now), paid);
  assert.equal(planAccess({ state: "paid", plan: "monthly", until: null }).plan, "free");
});
test("Malformed grant data never gives paid access", () => {
  for (const value of [
    { plan: "admin", date: null },
    { plan: "plus" },
    { plan: "sat", date: "2027-02-29" },
    { ...grant, owner: true },
  ])
    assert.equal(activeGrant(value, now), null);
});
