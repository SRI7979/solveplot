/** Free audit of the frozen, full-candidate-prompt comparison. Never calls AI. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { normalizeDesmosExpressions } from "../src/lib/desmos-latex";

const root = ".solveplot-debug/discovery-workflow-20261106";
const evidence = "evals/reports/evidence";
mkdirSync(evidence, { recursive: true });
type CandidateResponse = ReturnType<typeof candidatesResponseSchema.parse>;
type JournalRecord = {
  id: string; source: string; hash: string; status?: string; error?: string;
  countedInputTokens?: number; msIncludingCount?: number; costUsd?: number;
  model?: string; tier?: string; parsed?: unknown;
  usage?: { inputTokens: number; cachedTokens: number; cacheWrite12hTokens: number; outputTokens: number; reasoningTokens: number };
};
type SelectionModules = { candidatesResponseSchema: typeof candidatesResponseSchema; selectMethods: typeof selectMethods; repairDesmosNativePlans: typeof repairDesmosNativePlans; repairIntegerFactorExtremum: typeof repairIntegerFactorExtremum; repairQuadraticRationalIntercept: typeof repairQuadraticRationalIntercept };
const current: SelectionModules = { candidatesResponseSchema, selectMethods, repairDesmosNativePlans, repairIntegerFactorExtremum, repairQuadraticRationalIntercept };
const baseline: SelectionModules = {
  ...await import(pathToFileURL(path.resolve(root, "before-source/src/lib/strategy-selection.ts")).href),
  ...await import(pathToFileURL(path.resolve(root, "before-source/src/lib/desmos-native-plans.ts")).href),
  ...await import(pathToFileURL(path.resolve(root, "before-source/src/lib/semantic-repairs.ts")).href),
};
function selection(output: unknown, modules: SelectionModules, repair: boolean) {
  try {
    let parsed = modules.candidatesResponseSchema.parse(output);
    if (parsed.status !== "solved") return { status: parsed.status };
    if (repair) parsed = modules.repairDesmosNativePlans(modules.repairIntegerFactorExtremum(modules.repairQuadraticRationalIntercept(parsed)));
    const result = modules.selectMethods(parsed);
    return { winner: result.winnerId, methods: result.methods.map(m => ({ id: m.id, rows: m.rows.map(r => r.latex), answer: m.answer, cost: m.cost, mathScore: m.mathScore, rejected: m.rejected, repairs: m.repairs, studentWork: m.studentWork ?? null })) };
  } catch (error) { return { error: error instanceof Error ? error.message : String(error) }; }
}
const plans: { id: string; result: { ok: true; methods: { techniqueId: string; rows: ReturnType<typeof normalizeDesmosExpressions>; answerState: CandidateResponse["candidates"][number]["answerState"] }[] } }[] = [];
const records = ["before", "after", "transfer-before", "transfer-after"].flatMap(phase => {
  const journal = JSON.parse(readFileSync(`evals/results/discovery-workflow-20261106-${phase}.json`, "utf8")) as { records: JournalRecord[] };
  const frozen = JSON.parse(readFileSync(`${root}/${phase}-requests.json`, "utf8")) as { requests: { id: string; hash: string; body: { input: unknown } }[] };
  return journal.records.map(record => {
    const raw = record.parsed ? candidatesResponseSchema.safeParse(record.parsed) : null;
    const candidates = raw?.success ? raw.data.candidates : [];
    if (candidates.length) plans.push({ id: `${phase}/${record.id}`, result: { ok: true, methods: candidates.filter(c => c.rows.length > 0).map(c => ({ techniqueId: c.techniqueId, rows: normalizeDesmosExpressions(c.rows.map(r => ({ latex: r.latex, purpose: "", slider: r.slider }))), answerState: c.answerState })) } });
    const request = frozen.requests.find(r => r.id === record.id)!;
    return {
      phase, id: record.id, source: record.source, requestHash: record.hash,
      inputHash: createHash("sha256").update(JSON.stringify(request.body.input)).digest("hex"),
      status: record.status, error: record.error, model: record.model, tier: record.tier,
      msIncludingCount: record.msIncludingCount, usage: record.usage, costUsd: record.costUsd,
      modelPreference: raw?.success ? raw.data.preferredTechniqueId : null,
      candidates: candidates.map(c => ({ technique: c.techniqueId, answer: c.answer, rows: c.rows.map(r => r.latex), result: c.result, cost: c.cost, studentWork: c.studentWork ?? null })),
      baselineSelectionWithoutFamilyRepair: selection(record.parsed, baseline, false),
      currentSelectionWithoutFamilyRepair: selection(record.parsed, current, false),
      currentSelectionWithExistingRepairs: selection(record.parsed, current, true),
    };
  });
});
writeFileSync(`${root}/model-plans.json`, JSON.stringify({ label: "discovery-workflow-original-model-candidates", fullResults: plans }, null, 2));
const captureDir = "/Users/srichalla/Documents/Desmo/evals/results";
const captureFiles = ["discovery-final-tangent-20261025.json", "reliability-guard-final-20261025.json", "reliability-diagram-v11-20261025.json"];
// Explicit arguments select the existing captures; absent files are reported,
// not counted as successful replay coverage.
const replayFiles = process.argv.slice(2).length ? process.argv.slice(2) : captureFiles.map(file => path.join(captureDir, file));
function winner(output: unknown, modules: SelectionModules) {
  const result = selection(output, modules, true);
  if (!("methods" in result) || !result.methods) return result;
  const method = result.methods.find(m => m.id === result.winner);
  return method ? { id: method.id, answer: method.answer, rows: method.rows } : null;
}
const replays = replayFiles.map(file => {
  if (!existsSync(file)) return { source: path.basename(file), missing: true };
  const capture = JSON.parse(readFileSync(file, "utf8")) as { records: { caseId: string; candidateOutputs?: { rejection?: unknown; output: unknown }[] }[] };
  return { source: path.basename(file), attempts: capture.records.length, calls: capture.records.flatMap(r => (r.candidateOutputs ?? []).filter(c => !c.rejection).map(c => {
    const before = winner(c.output, baseline), after = winner(c.output, current);
    return { caseId: r.caseId, before, after, unchanged: JSON.stringify(before) === JSON.stringify(after) };
  })) };
});
const report = {
  scope: "One full production candidate request per phase per question. Original model rows are audited before family repairs. This is not an image, explanation, recovery, or complete live-pipeline benchmark. Latency includes the input-token counter. Existing historical captures are replayed, not new inference.",
  totalUsageUsd: Number(records.reduce((sum, r) => sum + (r.costUsd ?? 0), 0).toFixed(6)), records, replays,
};
writeFileSync(`${evidence}/discovery-workflow-20261106-summary.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ totalUsageUsd: report.totalUsageUsd, records: records.map(r => ({ phase: r.phase, id: r.id, modelPreference: r.modelPreference, selected: "winner" in r.currentSelectionWithoutFamilyRepair ? r.currentSelectionWithoutFamilyRepair.winner : r.currentSelectionWithoutFamilyRepair })), replays: replays.map(r => ({ source: r.source, missing: r.missing, attempts: r.attempts, calls: r.calls?.length, changed: r.calls?.filter(c => !c.unchanged).length })) }, null, 2));
