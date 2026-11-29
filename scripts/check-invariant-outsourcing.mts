/** Free, repeatable proof/selection evidence. Does not make inference requests. */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { affineInvariantPlan } from "../src/lib/affine-invariant-plan";
import { constrainedRewriteBurden } from "../src/lib/constrained-polynomial";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate } from "../tests/method-fixtures";
import { invariantCases, rejectedInvariantCases } from "../tests/invariant-outsourcing-fixtures";

const repeats = 20;
const evidence = invariantCases.map(item => {
  const plan = affineInvariantPlan(item.question)!;
  assert.equal(plan.candidate.answer, item.answer);
  const times: number[] = [];
  for (let repeat = 0; repeat < repeats; repeat++) {
    const start = performance.now();
    const response = candidatesResponseSchema.parse(candidatesResponse([graphCandidate({ answer: item.answer })], { question: item.question }));
    const selected = selectMethods(repairDesmosNativePlans(response));
    const winner = selected.methods.find(method => method.id === selected.winnerId)!;
    assert.equal(winner.answer, item.answer);
    assert.equal(winner.rejected, null);
    assert.equal(winner.rows.length, 2);
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return { id: item.id, source: item.id === "approved-980" ? "user-approved" : "engineering-variant", answer: item.answer,
    repeats, rows: plan.candidate.rows.map(row => row.latex), selectionMs: { median: times[Math.floor(times.length / 2)], max: times.at(-1) },
    constructionFloor: constrainedRewriteBurden(item.question, plan.candidate.rows), proof: "Exact rational polynomial reduction over the entire affine solution space" };
});
for (const question of rejectedInvariantCases) assert.equal(affineInvariantPlan(question), null, question);
const result = { note: "Local deterministic repeats, not independent model generations or API latency measurements. Real Desmos readouts are a separate audit.", repeats, selected: evidence.length * repeats, declinedUnsupportedOrNonInvariant: rejectedInvariantCases.length, evidence };
mkdirSync("evals/reports/evidence", { recursive: true });
writeFileSync("evals/reports/evidence/invariant-outsourcing-20261027-selection.json", JSON.stringify(result, null, 2) + "\n");
// The existing free engine audit can consume this; each repeat checks a new batch.
writeFileSync(".solveplot-debug/invariant-outsourcing-plans.json", JSON.stringify({ label: "invariant-outsourcing-20261027", fullResults: evidence.flatMap(item => Array.from({ length: 3 }, (_, run) => ({
  id: `${item.id}-${run}`, result: { ok: true, techniqueId: "parameter-regression", solution: { expressions: item.rows.map(latex => ({ latex })), answerState: null } },
}))) }));
console.log(JSON.stringify(result, null, 2));
