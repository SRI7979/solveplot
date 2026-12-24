import { test } from "node:test";
import assert from "node:assert/strict";
import { limit } from "../src/lib/billing/preview-gates";
import {
  caps,
  counts,
  fresh,
  parseSample,
} from "../src/lib/billing/simulation";

for (const plan of ["free", "plus", "monthly", "sat"] as const) {
  test(plan + " uses account windows without any browser usage records", () => {
    const cap = caps(plan);
    const used = {
      solves: cap.solves,
      replies: cap.replies ?? 150,
      advanced: cap.advanced,
    };
    const slots = {
      solves: 5000,
      daily: cap.replies ? 3000 : undefined,
      advanced: 4000,
      rate: 2000,
    };
    const state = parseSample(JSON.stringify({ ...fresh, plan, slots, used }));
    assert.deepEqual(counts(state, 1000), used);
    assert.equal(limit(state, "solves", 1000)?.reset, 5000);
    assert.equal(limit(state, "solves", 5000), undefined);
    assert.equal(
      limit(state, "replies", 1000)?.reset,
      cap.replies ? 3000 : 2000,
    );
    assert.equal(limit(state, "replies", 3000), undefined);
    if (cap.advanced) assert.equal(limit(state, "advanced", 3000)?.reset, 4000);
    else assert.equal(limit(state, "advanced", 3000)?.feature, "advanced");
  });
}
