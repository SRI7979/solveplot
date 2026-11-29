/** Free selection replay. Never invokes a model or changes the budget ledger.
 * Optional capture paths are historical benchmark JSON files; --baseline-lib
 * points to a preserved src/lib directory for a like-for-like code comparison.
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as selection from "../src/lib/strategy-selection";
import * as native from "../src/lib/desmos-native-plans";
import * as repairs from "../src/lib/semantic-repairs";
import { affineInvariantPlan } from "../src/lib/affine-invariant-plan";
import { constrainedRewriteBurden } from "../src/lib/constrained-polynomial";
import { expectedInvariantRows, mathWrappers, screenshotCandidates, screenshotDerivative, screenshotVariants } from "../tests/method-consistency-fixtures";

const outputDirectory = "evals/reports/evidence";
const scratch = ".solveplot-debug/method-consistency-20261030";
mkdirSync(outputDirectory, { recursive: true });
mkdirSync(scratch, { recursive: true });
const args = process.argv.slice(2);
const baselinePath = args.find(arg => arg.startsWith("--baseline-lib="))?.slice("--baseline-lib=".length);
const baseline = baselinePath ? {
  selection: await import(pathToFileURL(path.resolve(baselinePath, "strategy-selection.ts")).href) as typeof selection,
  native: await import(pathToFileURL(path.resolve(baselinePath, "desmos-native-plans.ts")).href) as typeof native,
  repairs: await import(pathToFileURL(path.resolve(baselinePath, "semantic-repairs.ts")).href) as typeof repairs,
} : null;
const current = { selection, native, repairs };
type Modules = typeof current;
function replay(outputs: { rejection?: unknown; output: unknown }[], modules: Modules) {
  let result: ReturnType<typeof selection.selectMethods> | null = null;
  for (const call of outputs) {
    if (call.rejection) continue;
    const parsed = modules.selection.candidatesResponseSchema.parse(call.output);
    if (parsed.status !== "solved") continue;
    const repaired = modules.native.repairDesmosNativePlans(modules.repairs.repairIntegerFactorExtremum(modules.repairs.repairQuadraticRationalIntercept(parsed)));
    try {
      const next = modules.selection.selectMethods(repaired);
      result = result ? modules.selection.mergeSelections(result, next) : next;
    } catch { /* Record no surviving winner rather than omitting a failure. */ }
  }
  const winner = result?.methods.find(method => method.id === result!.winnerId);
  return winner ? { ...winner, offeredCalculatorMethods: result!.methods
    .filter(method => method.rejected === null && method.rows.length > 0).map(method => method.techniqueId) } : null;
}

const screenshot = screenshotVariants.map((question, index) => {
  const output = [{ output: screenshotCandidates(question) }];
  const before = baseline ? replay(output, baseline) : null;
  const winner = replay(output, current)!;
  assert.deepEqual(winner.rows.map(row => row.latex), expectedInvariantRows);
  return { format: ["plain", "dollar-inline", "dollar-display", "latex-inline", "latex-display"][index],
    before: before?.techniqueId ?? null, after: winner.techniqueId,
    substitutionFloor: constrainedRewriteBurden(question, screenshotDerivative.rows!), rows: winner.rows.map(row => row.latex) };
});

const families = [
  { name: "user-original", target: "8x^2+18x+8xy+9y+2y^2", condition: "2x+y=20", answer: "980" },
  { name: "changed-coefficients", target: "12u^2+12uv+3v^2+10u+5v", condition: "2u+v=7", answer: "182" },
  { name: "changed-sign", target: "u^2-2uv+v^2+u-v", condition: "u-v=3", answer: "12" },
];
const plans = families.flatMap(family => mathWrappers.map((wrap, index) => {
  const question = `What is the value of the expression ${wrap(family.target)} when ${wrap(family.condition)}?`;
  const plan = affineInvariantPlan(question)!;
  assert.equal(plan?.candidate.answer, family.answer);
  return { id: `${family.name}-format-${index + 1}`, expected: Number(family.answer), result: { ok: true,
    techniqueId: plan.candidate.techniqueId, solution: { expressions: plan.candidate.rows, answerState: null } } };
}));
const cohorts = args.filter(arg => !arg.startsWith("--")).map(file => {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const reports = data.records.map((record: { caseId: string; runIndex: number; candidateOutputs?: { rejection?: unknown; output: unknown }[] }) => {
    const outputs = record.candidateOutputs ?? [];
    const before = baseline ? replay(outputs, baseline) : null;
    const winner = replay(outputs, current);
    const signature = (method: typeof winner) => method ? [method.techniqueId, method.answer, method.rows.map(row => row.latex)] : null;
    return { caseId: record.caseId, runIndex: record.runIndex, before: before?.techniqueId ?? null,
      after: winner?.techniqueId ?? null, calculator: Boolean(winner?.rows.length),
      offeredCalculatorMethods: winner?.offeredCalculatorMethods ?? [],
      unchanged: baseline ? JSON.stringify(signature(before)) === JSON.stringify(signature(winner)) : null };
  });
  return { source: path.basename(file), reports };
});
const report = { note: "Free code replay, not new model inference. Screenshot candidates are reconstructed, not the original provider response. Changed coefficients are agent-authored controls. Baseline is a preserved source version, not a verified production build.", screenshot, cohorts };
writeFileSync(`${outputDirectory}/method-consistency-20261030-replay.json`, `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(`${scratch}/plans.json`, JSON.stringify({ label: "method-consistency-20261030", fullResults: plans }, null, 2));
console.log(JSON.stringify({ screenshot, cohorts: cohorts.map(cohort => ({ source: cohort.source,
  attempts: cohort.reports.length, changed: cohort.reports.filter((report: { unchanged: boolean | null }) => report.unchanged === false),
  noCalculatorWinner: cohort.reports.filter((report: { calculator: boolean }) => !report.calculator) })) }, null, 2));
