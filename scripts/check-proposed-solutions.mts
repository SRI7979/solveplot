/** Free proof/selection replay and real-engine input generation. No API calls. */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { proveProposedSolutions, proposedSolutionsPlan } from "../src/lib/proposed-solutions-plan";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { candidatesResponse } from "../tests/method-fixtures";
import { proposedVariants, proposedChoices, proposedQuestion, separateGraphs } from "../tests/proposed-solutions-fixtures";

const scratch = ".solveplot-debug/strategy-quality-20261101";
mkdirSync(scratch, { recursive: true });
const variants = proposedVariants.map(variant => {
  const proof = proveProposedSolutions(variant.question, proposedChoices)!;
  const plan = proposedSolutionsPlan(variant.question, proposedChoices)!;
  assert.deepEqual(proof.sampleValues, variant.values);
  const selected = selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([], { question: variant.question, choices: proposedChoices }))));
  const winner = selected.methods.find(method => method.id === selected.winnerId)!;
  assert.equal(winner.techniqueId, "answer-choice-list");
  assert.deepEqual(winner.rows.map(row => row.latex), plan.candidate.rows.map(row => row.latex));
  return { ...variant, proof, rows: winner.rows, result: winner.result, mathScore: winner.mathScore };
});
const separate = separateGraphs();
const selected = selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([separate], { question: proposedQuestion, choices: proposedChoices }))));
assert.ok(selected.methods.some(method => method.techniqueId === "graph-each-choice" && !method.rejected));
writeFileSync(`${scratch}/native-plans.json`, JSON.stringify({ label: "proposed-solutions-native-and-graph-control", fullResults: [
  ...variants.map(variant => ({ id: variant.id, result: { ok: true, methods: [{ techniqueId: "authored-list", rows: variant.rows, answerState: null }] } })),
  { id: "authored-separate-graph-control", result: { ok: true, methods: [{ ...separate, answerState: null }] } },
] }, null, 2));

const args = process.argv.slice(2);
const baselinePath = args.find(arg => arg.startsWith("--baseline-lib="))?.slice(15);
type ReplayModules = { candidatesResponseSchema: typeof candidatesResponseSchema; selectMethods: typeof selectMethods; repairDesmosNativePlans: typeof repairDesmosNativePlans; repairIntegerFactorExtremum: typeof repairIntegerFactorExtremum; repairQuadraticRationalIntercept: typeof repairQuadraticRationalIntercept };
const current: ReplayModules = { candidatesResponseSchema, selectMethods, repairDesmosNativePlans, repairIntegerFactorExtremum, repairQuadraticRationalIntercept };
const baseline: ReplayModules | null = baselinePath ? {
  ...await import(pathToFileURL(path.resolve(baselinePath, "strategy-selection.ts")).href),
  ...await import(pathToFileURL(path.resolve(baselinePath, "desmos-native-plans.ts")).href),
  ...await import(pathToFileURL(path.resolve(baselinePath, "semantic-repairs.ts")).href),
} : null;
function replay(output: unknown, modules: ReplayModules) {
  try {
    const parsed = modules.candidatesResponseSchema.parse(output);
    if (parsed.status !== "solved") return null;
    const result = modules.selectMethods(modules.repairDesmosNativePlans(modules.repairIntegerFactorExtremum(modules.repairQuadraticRationalIntercept(parsed))));
    const winner = result.methods.find(method => method.id === result.winnerId)!;
    return [winner.techniqueId, winner.answer, winner.rows.map(row => row.latex)];
  } catch { return null; }
}
const cohorts = args.filter(arg => !arg.startsWith("--")).map(file => {
  const capture = JSON.parse(readFileSync(file, "utf8"));
  const attempts = capture.records.map((record: { caseId: string; candidateOutputs?: { rejection?: unknown; output: unknown }[] }) => {
    const outputs = record.candidateOutputs?.filter(call => !call.rejection) ?? [];
    return { caseId: record.caseId, calls: outputs.map(call => {
      const before = baseline ? replay(call.output, baseline) : null, after = replay(call.output, current);
      return { before, after, unchanged: baseline ? JSON.stringify(before) === JSON.stringify(after) : null };
    }) };
  });
  return { source: path.basename(file), attempts };
});
const proofReport = { note: "User-supplied original; changed variants and graph control are authored regression fixtures. Replays do not measure model discovery or latency.", variants,
  selection: selected.methods.map(method => ({ technique: method.techniqueId, recommended: method.id === selected.winnerId, rows: method.rows.length, mathScore: method.mathScore, cost: method.cost, rejected: method.rejected })), cohorts };
writeFileSync("evals/reports/evidence/strategy-quality-20261101-selection.json", JSON.stringify(proofReport, null, 2));
console.log(JSON.stringify({ variants: variants.length, selection: proofReport.selection, cohorts: cohorts.map(cohort => ({ source: cohort.source, attempts: cohort.attempts.length, changedCalls: cohort.attempts.flatMap((attempt: { calls: { unchanged: boolean | null }[] }) => attempt.calls).filter((call: { unchanged: boolean | null }) => call.unchanged === false).length })) }, null, 2));
