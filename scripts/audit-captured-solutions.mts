/** Real Desmos audit of benchmark winners. No OpenAI requests. */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { RunRecord } from "../evals/benchmark/score";
import type { Solution } from "../src/lib/solver-schema";

const flag = (name: string) => process.argv.slice(2).find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const resultFile = flag("results");
if (!resultFile) throw new Error("Use --results=evals/results/<benchmark>.json (created with --capture-solution).");
const source = JSON.parse(readFileSync(resultFile, "utf8")) as { label: string; records: RunRecord[] };
if (!/^[a-zA-Z0-9_-]+$/.test(source.label)) throw new Error("Unsafe benchmark label.");
const directory = flag("output-dir") ?? "evals/reports/evidence";
mkdirSync(directory, { recursive: true });
const rawFile = path.join(directory, `${source.label}-desmos.json`);
const summaryFile = path.join(directory, `${source.label}-readouts.json`);
const temporary = mkdtempSync(path.join(os.tmpdir(), "solveplot-emitted-audit-"));
const fullResults = source.records.map((record) => ({
  id: `${record.caseId}@run${record.runIndex + 1}`,
  result: { ok: record.ok, techniqueId: record.winner?.techniqueId, solution: record.capturedSolution },
}));
if (source.records.some((record) => record.ok && !record.clarification && !record.capturedSolution)) {
  throw new Error("Successful records lack captured solutions; rerunning model calls is not part of this script.");
}
const inputFile = path.join(temporary, "plans.json");
writeFileSync(inputFile, JSON.stringify({ label: source.label, fullResults }));
const child = spawnSync(process.execPath, ["--import", "tsx", "scripts/check-desmos-preflight.mts", `--results=${inputFile}`, `--output=${rawFile}`], { stdio: "inherit", env: process.env });
if (child.status !== 0) throw new Error(`Desmos audit failed (${child.status}): ${child.error?.message ?? "see output"}`);
type Checked = { label: string; verdict: { status: string; errors?: unknown[]; evaluations?: Record<string, { type: string; value: number | number[] } | null> } };
const engine = JSON.parse(readFileSync(rawFile, "utf8")) as { desmos: string; checkedAt: string; audit: Checked[] };
const readouts = source.records.map((record) => {
  const solution = record.capturedSolution as Solution | undefined;
  const tested = engine.audit.find((entry) => entry.label.startsWith(`${record.caseId}@run${record.runIndex + 1} `));
  const result = solution?.result;
  const row = result?.row ? tested?.verdict.evaluations?.[String(result.row)] : null;
  const expected = result?.value ?? null;
  const evaluated = row?.value;
  const shown = typeof evaluated === "number" ? evaluated
    : Array.isArray(evaluated) && result?.listIndex ? evaluated[result.listIndex - 1] ?? null : null;
  return {
    caseId: record.caseId, runIndex: record.runIndex, techniqueId: record.winner?.techniqueId,
    answerCorrectByLabel: record.answerCorrect, strategyClassById: record.strategyClass,
    engineStatus: tested?.verdict.status ?? (solution?.expressions.length === 0 ? "written_not_applicable" : "not_tested"),
    errors: tested?.verdict.errors ?? [], resultType: result && "type" in result ? result.type : null,
    declaredResultRow: result?.row ?? null, claimedValue: expected, emittedValue: shown,
    numericDelta: expected !== null && shown !== null ? shown - expected : null,
    // A regression row exposes parameters, not expressionAnalysis numericValue;
    // all evaluations remain available for a human to check that readout.
    evaluations: tested?.verdict.evaluations ?? {}, discovery: record.discovery,
  };
});
writeFileSync(summaryFile, JSON.stringify({ label: source.label, desmos: engine.desmos, checkedAt: engine.checkedAt, source: resultFile, note: "Engine clean means syntactically accepted, not proof of a correct method. Numeric deltas are raw readouts, not rounding approval. Graphical and written proofs require semantic review.", records: readouts }, null, 2));
console.log(`Readout evidence: ${summaryFile}`);
