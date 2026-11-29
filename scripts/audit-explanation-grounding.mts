/** Offline replay of narrow grounding checks against saved, actually generated explanations. */
import { readFileSync, writeFileSync } from "node:fs";
import { explanationGroundingIssues } from "../src/lib/method-presentation";
import { checkMethodReadout } from "../src/lib/desmos-preflight";
import type { Solution } from "../src/lib/solver-schema";
import type { PreflightVerdict } from "../src/lib/desmos-preflight";

const sources = [
  ["discovery-final-tangent-20261025", "discovery-final-tangent-20261025"],
  ["reliability-guard-final-20261025", "reliability-guard-final-20261025"],
  ["reliability-diagram-v11-20261025", "reliability-diagram-v11-20261025"],
];
const records = sources.flatMap(([capture, engine]) => {
  const data = JSON.parse(readFileSync(`evals/results/${capture}.json`, "utf8")) as { records: { caseId: string; runIndex: number; capturedSolution?: Solution }[] };
  let audits: { label: string; verdict: PreflightVerdict }[] = [];
  try { audits = JSON.parse(readFileSync(`evals/reports/evidence/${engine}-desmos.json`, "utf8")).audit; } catch { /* explicitly absent below */ }
  return data.records.flatMap(record => {
    const s = record.capturedSolution;
    if (!s || s.status !== "solved") return [];
    const issues = explanationGroundingIssues(s.question, { rows: s.expressions }, {
      why: s.why, purposes: s.expressions.map(row => row.purpose), steps: s.steps, readAnswer: s.readAnswer, handMath: s.handMath,
    });
    const tested = audits.find(item => item.label.startsWith(`${record.caseId}@run${record.runIndex + 1} `));
    const checked = tested ? checkMethodReadout(s.result, tested.verdict) : null;
    return [{ capture, caseId: record.caseId, run: record.runIndex + 1, groundingIssues: issues,
      previousEngineStatus: tested?.verdict.status ?? "not_audited", readoutStatus: checked?.status ?? "not_audited",
      readoutErrors: checked?.status === "error" ? checked.errors : [] }];
  });
});
const summary = { scope: "Offline rejection replay, not regenerated explanations, not live latency or a complete semantic-quality score.", total: records.length,
  explanationsFlagged: records.filter(r => r.groundingIssues.length).length,
  cleanButContradictory: records.filter(r => r.previousEngineStatus === "clean" && r.readoutStatus === "error").length, records };
const target = "evals/reports/evidence/grounding-replay-20261026.json";
writeFileSync(target, JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ ...summary, records: records.filter(r => r.groundingIssues.length || r.readoutErrors.length), target }, null, 2));
