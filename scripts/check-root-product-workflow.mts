/** Offline selection/proof audit. Does not call a model, browser, or network. */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { proveRootRelationship } from "../src/lib/root-relationship-proof";
import { toNumber } from "../src/lib/linear-forms";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse } from "../tests/method-fixtures";
import { rootProductScreenshotQuestion, rootProductVariants, screenshotIdentityCandidate, rootProductPaperCandidate } from "../tests/root-product-fixtures";

const cases = [{ id: "user-screenshot", question: rootProductScreenshotQuestion, value: 0.125 }, ...rootProductVariants];
const results = cases.map(item => {
  // The identity candidate is reconstructed only for the original screenshot.
  const identity = item.id === "user-screenshot" ? screenshotIdentityCandidate() : null;
  const paper = { ...rootProductPaperCandidate(), answer: String(item.value), result: { ...rootProductPaperCandidate().result, detail: `The exact source relationship gives ${item.value}` } };
  const orders = identity ? [[identity, paper], [paper, identity], [identity], [paper]] : [[paper], []];
  const runs = orders.map(candidates => {
    const original = candidatesResponseSchema.parse(candidatesResponse(candidates, { question: item.question, preferredTechniqueId: "identity-regression" }));
    const selection = selectMethods(repairDesmosNativePlans(original));
    const winner = selection.methods.find(method => method.id === selection.winnerId)!;
    const proof = proveRootRelationship(item.question, winner.rows);
    assert.ok(proof);
    assert.equal(toNumber(proof.exact), item.value);
    return {
      winner: { technique: winner.techniqueId, answer: winner.answer, rows: winner.rows.map(row => row.latex), cost: winner.cost, bounds: winner.graphBounds },
      exactValue: String(proof.exact.n) + "/" + String(proof.exact.d),
      alternatives: selection.methods.filter(method => method.id !== winner.id && !method.rejected).map(method => ({ technique: method.techniqueId, cost: method.cost })),
    };
  });
  assert.equal(new Set(runs.map(run => JSON.stringify(run.winner.rows))).size, 1);
  return { id: item.id, source: item.id === "user-screenshot" ? "User screenshot transcription; reconstructed candidate, not an API capture" : "Agent-authored coefficient/label variation", runs };
});

const output = "evals/reports/evidence/root-product-discovery-20261105.json";
mkdirSync("evals/reports/evidence", { recursive: true });
writeFileSync(output, JSON.stringify({
  scope: "Offline exact proof and deterministic selection only; no fresh model discovery, real Desmos, or latency measurement",
  cases: results.length,
  selectionRuns: results.reduce((total, item) => total + item.runs.length, 0),
  paidCalls: 0,
  results,
}, null, 2) + "\n");
console.log(`Verified ${results.length} source variants with stable selection; saved ${output}`);
