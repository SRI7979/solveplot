/** Free aggregate of the three original observations and the explicitly requested Mini supplement. */
import { readFileSync, writeFileSync } from "node:fs";
import { similarityReadoutConflict } from "../src/lib/similarity-validation";

type ModelRecord = { model: string; effort: string; actualModel: string; appliedTier: string; status: string; ms: number; usage: { inputTokens: number; cachedTokens: number; outputTokens: number; reasoningTokens: number }; visibleOutputTokens: number; costUsd: number; commonPromptHash: string; parsed: { answer: string; rows: string[] } };
type Verdict = { status: string; rows: number; evaluations?: Record<string, unknown>; errors?: { row: number; message: string }[] };
type Audit = { label: string; verdict: Verdict };
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const original = read("evals/results/reliability-luna-single-20261026.json") as { caseId: string; commonPromptHash: string; records: ModelRecord[]; outputCap: number; expectedAnswer: string };
const supplement = read("evals/results/reliability-mini-single-20261026.json") as { commonPromptHash: string; records: ModelRecord[]; outputCap: number; budget: unknown };
if (original.records.length !== 3 || supplement.records.length !== 1 || supplement.commonPromptHash !== original.commonPromptHash || supplement.outputCap !== original.outputCap) throw new Error("Comparison configurations differ or contain duplicate attempts.");
const problem = read(original.caseId) as { problem: string };
const originalAudit = read("evals/reports/evidence/luna-single-20261026-desmos.json") as { audit: Audit[] };
const readoutAudit = read("evals/reports/evidence/luna-single-readouts-20261026-desmos.json") as { audit: Audit[] };
const miniAudit = read("evals/reports/evidence/mini-single-20261026-desmos.json") as { audit: Audit[] };
const all = [...original.records, ...supplement.records];
if (!all.every(record => record.commonPromptHash === original.commonPromptHash)) throw new Error("A request used a different prompt.");
const rows = all.map((record, index) => {
  const engine = index < 3 ? originalAudit.audit.find(item => item.label.startsWith(`${index} `)) : miniAudit.audit[0];
  const readout = index === 0 || index === 3 ? engine : readoutAudit.audit.find(item => item.label.startsWith(`${index}-`));
  const conflict = similarityReadoutConflict(problem.problem, Number(record.parsed.answer));
  return { model: record.model, effort: record.effort, actualModel: record.actualModel, appliedTier: record.appliedTier,
    seconds: record.ms / 1000, ...record.usage, visibleOutputTokens: record.visibleOutputTokens, costUsd: record.costUsd,
    answer: record.parsed.answer, answerCorrect: record.parsed.answer === original.expectedAnswer,
    engineStatus: engine?.verdict.status ?? "not_audited", engineErrors: engine?.verdict.errors ?? [],
    sourceConditionConflict: conflict, workingMethod: record.parsed.answer === original.expectedAnswer && engine?.verdict.status === "clean" && !conflict,
    calculatorRows: record.parsed.rows, readoutEvidence: readout?.verdict ?? null,
    diagnosticRowAppended: index === 1 || index === 2, commonPromptHash: record.commonPromptHash,
    semanticIssues: index === 3 ? ["Omits the given JK=40 constraint.", "Fixes an arbitrary physical angle a=1.", "Claims LM=100 despite the necessary AA ratio.", "Unsupported expressions; see real-engine errors."] : [],
  };
});
const report = { scope: "Four single compact observations: original three plus one later Mini Low request. Frozen prompt, 4096 output cap, low verbosity, JSON mode, requested priority. No production latency, repeated reliability, p50/p95, or simultaneous-load claim.",
  requestCount: all.length, expectedAnswer: original.expectedAnswer, totalCostUsd: Number(all.reduce((sum, record) => sum + record.costUsd, 0).toFixed(6)), rows, budget: supplement.budget };
writeFileSync("evals/reports/evidence/four-model-single-20261026-summary.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ requestCount: report.requestCount, totalCostUsd: report.totalCostUsd, results: rows.map(({ model, effort, seconds, reasoningTokens, costUsd, answer, engineStatus, workingMethod }) => ({ model, effort, seconds, reasoningTokens, costUsd, answer, engineStatus, workingMethod })) }, null, 2));
