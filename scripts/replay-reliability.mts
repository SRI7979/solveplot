/** Replay captured candidates through current selection. No model calls or inferred timing. */
import { readFileSync, writeFileSync } from "node:fs";
import { candidatesResponseSchema, mergeSelections, selectMethods } from "../src/lib/strategy-selection";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import type { RunRecord } from "../evals/benchmark/score";
import type { CandidateOutput } from "../src/lib/solve-pipeline";
import type { Solution } from "../src/lib/solver-schema";

const file = process.argv[2];
if (!file) throw new Error("Pass a captured benchmark JSON path.");
const label = process.argv[3] ?? "reliability-v11-replay";
if (!/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error("Unsafe output label.");
const data = JSON.parse(readFileSync(file, "utf8")) as { label: string; records: RunRecord[] };
const reports: Record<string, unknown>[] = [];
const fullResults = [];
for (const record of data.records) {
  if (!record.winner) continue;
  let selected: ReturnType<typeof selectMethods> | undefined;
  let rejection: string | undefined;
  for (const call of (record.candidateOutputs ?? []) as CandidateOutput[]) {
    if (call.rejection) continue;
    const parsed = candidatesResponseSchema.parse(call.output);
    if (parsed.status !== "solved") continue;
    const repaired = repairDesmosNativePlans(repairIntegerFactorExtremum(repairQuadraticRationalIntercept(parsed)));
    try {
      const current = selectMethods(repaired);
      selected = selected ? mergeSelections(selected, current) : current;
    } catch (error) {
      rejection = error instanceof Error ? error.message : String(error);
    }
  }
  if (!selected) {
    reports.push({caseId:record.caseId,runIndex:record.runIndex,previous:record.winner.techniqueId,current:null,changed:true,requiresModelRetry:true,rejection});
    continue;
  }
  const winner = selected.methods.find(method => method.id === selected!.winnerId)!;
  const rows = winner.rows.map(row => row.latex);
  const oldRows = (record.capturedSolution as Solution | undefined)?.expressions.map(row => row.latex);
  reports.push({ caseId: record.caseId, runIndex: record.runIndex, previous: record.winner.techniqueId,
    current: winner.techniqueId, changed: JSON.stringify(rows) !== JSON.stringify(oldRows),
    rejected: selected.methods.filter(method => method.rejected).map(method => ({ technique: method.techniqueId, rejection: method.rejected })), rows });
  fullResults.push({ id: `${record.caseId}@${record.runIndex}`, result: { ok: true, techniqueId: winner.techniqueId,
    solution: { expressions: winner.rows, answerState: winner.answerState } } });
}
const target = `evals/reports/evidence/${label}.json`;
writeFileSync(target, JSON.stringify({ source: file, note: "Current selection replay only; no live latency or cost claim.", reports }, null, 2));
writeFileSync(`.solveplot-debug/${label}-plans.json`, JSON.stringify({ label, fullResults }));
console.log(JSON.stringify({ compared: reports.length, changed: reports.filter(item => item.changed), target }, null, 2));
