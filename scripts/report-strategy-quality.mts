/** Free grading/evidence aggregation; no requests or budget mutations. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { costUsd, rateFor } from "../src/lib/model-pricing";

const load = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const capture = load("evals/results/strategy-quality-20261101.json");
const engine = load("evals/reports/evidence/strategy-quality-20261101-model-desmos.json");
const native = load("evals/reports/evidence/strategy-quality-20261101-native-desmos.json");
const selection = load("evals/reports/evidence/strategy-quality-20261101-selection.json");
const reviewedGrades: Record<string, { score: number; answerPoints: number; executionPoints: number; effortPoints: number; scopePoints: number; notes: string }> = {
  "gpt-6-luna-low": { score: 4, answerPoints: 2, executionPoints: 0, effortPoints: 0, scopePoints: 2,
    notes: "Correct B and exact residual argument. No simultaneous list. Bare a does not create the described slider; min=15 also includes an excluded endpoint. Four uncorrected rows fail in Desmos. Repeated substitutions are unnecessary." },
  "gpt-6-luna-medium": { score: 0, answerPoints: 0, executionPoints: 0, effortPoints: 0, scopePoints: 0,
    notes: "Truncated JSON mentions B but provides no complete method. No retry; unfinished outputs receive zero deliverable-quality credit." },
  "gpt-6.1-terra-low": { score: 10, answerPoints: 2, executionPoints: 3, effortPoints: 3, scopePoints: 2,
    notes: "Correct B; original residual function plus a simultaneous candidate list. All three rows run and the list is [0,36,0]. Correct exact factor/residual argument for every a>15. Student instructions require no factoring. Equivalent in quality to the reference list method." },
};
type RecordRow = { model: string; effort: string; status?: string; skipped?: string; parsed?: { rows: string[]; answer: string; readoutRow: number | null; readoutValue: unknown }; usage?: { inputTokens: number; cachedTokens: number; outputTokens: number; reasoningTokens: number; totalTokens: number }; actualModel?: string; appliedTier?: string; costUsd?: number; ms?: number };
type EngineCheck = { label: string; verdict: { status: string; evaluations?: Record<string, { type: string; value: unknown } | null> } };
const results = (capture.records as RecordRow[]).map(record => {
  if (record.skipped) return record;
  const key = `${record.model}-${record.effort}`;
  const checked = (engine.audit as EngineCheck[]).find(audit => audit.label.startsWith(key + " "));
  assert.equal(costUsd(record.usage!, rateFor(record.actualModel!, record.appliedTier).rate), record.costUsd);
  const result = record.parsed;
  const readout = result?.readoutRow ? checked?.verdict.evaluations?.[String(result.readoutRow)]?.value : null;
  if (result?.readoutValue !== null && result?.readoutValue !== undefined) assert.deepEqual(readout, result.readoutValue);
  return { ...record, grade: reviewedGrades[key], rows: result?.rows.length ?? null,
    engineStatus: checked?.verdict.status ?? "no complete rows", actualReadout: readout,
    listDiscovered: key === "gpt-6.1-terra-low", visibleTokens: record.usage!.outputTokens - record.usage!.reasoningTokens };
});
for (const [i, variant] of selection.variants.entries()) {
  assert.equal(native.audit[i].verdict.status, "clean");
  assert.deepEqual(native.audit[i].verdict.evaluations["3"].value, variant.values);
}
assert.ok(native.audit.every((audit: EngineCheck) => audit.verdict.status === "clean"));
const total = Number((capture.records as RecordRow[]).reduce((sum, row) => sum + (row.costUsd ?? 0), 0).toFixed(6));
const report = { date: "2026-11-01", promptHash: capture.promptHash,
  grading: "Agent-reviewed, single-question diagnostic: answer 2 + runnable complete calculator workflow 3 + minimal reproducible student work 3 + all-domain justification 2. Incomplete deliverables get 0. Not a human-certified model reliability score.",
  configurations: results, totalCostUsd: total, budget: capture.budget,
  remainingUsd: Number((5 - capture.budget.accountedUsd).toFixed(6)),
  nativePlans: { clean: native.audit.length, exactReadouts: selection.variants.length },
  replays: selection.cohorts.map((cohort: { source: string; attempts: { calls: { unchanged: boolean | null }[] }[] }) => ({ source: cohort.source, attempts: cohort.attempts.length,
    candidateCalls: cohort.attempts.flatMap(attempt => attempt.calls).length,
    changedCalls: cohort.attempts.flatMap(attempt => attempt.calls).filter(call => call.unchanged === false).length })),
  limitation: "Compact text requests before code changes; excludes production full library, ranking, repairs, explanation calls, and browser time. Original six graphs were not captured. No post-change model inference, deployment, or model switch." };
writeFileSync("evals/reports/evidence/strategy-quality-20261101-summary.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ totalCostUsd: report.totalCostUsd, remainingUsd: report.remainingUsd, nativePlans: report.nativePlans, replays: report.replays }, null, 2));
