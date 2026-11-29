/** Free, explicit semantic audit of the fixed compact diagnostic. Not a production benchmark. */
import { readFileSync, writeFileSync } from "node:fs";

type Record = { caseId: string; run: number; model: string; expected: string; ms: number; status: string; parsed: { answer: string } | null; usage: { reasoningTokens: number; inputTokens: number; cachedTokens: number }; costUsd: number };
type Audit = { label: string; verdict: { status: string } };
const records: Record[] = JSON.parse(readFileSync("evals/results/reliability-shortcut-probe-v2-20261026.json", "utf8")).records;
const audits: Audit[] = JSON.parse(readFileSync("evals/reports/evidence/shortcut-probe-v2-20261026-desmos.json", "utf8")).audit;
// Agent-reviewed classifications, grounded in the captured rows, not the model's technique name.
const native = new Set([1, 2, 7, 11, 15]);
const arithmetic = new Set([9, 13]);
const misleading = new Set([3, 4]);
const notes = [
  "Comments are invalid expressions; multi-letter lengths also need supported identifiers.",
  "Correct AA and proportion; appended diagnostic parameter readout confirms 16.",
  "Correct AA, proportion, and original numeric readout 16.",
  "Engine-clean arithmetic, wrong side correspondence, wrong answer 12.",
  "Prose rows error; justification incorrectly calls the vertical angles a common angle.",
  "Correct correspondence but m[list] is indexing, not multiplication; engine error.",
  "Output allowance exhausted; no complete JSON method.",
  "Complete identity fit; three distinct inputs suffice for the quadratic difference; returns -8.",
  "Manual quadratic formula; invalid comment/text rows; approved root fit not found.",
  "Correct calculator arithmetic from quadratic formula; approved root fit not found.",
  "Manual coefficient matching with unsupported prose/expand syntax.",
  "Identity fit returns 16; cross-multiplication/rearrangement is disclosed setup work.",
  "Correct stated answer but unsupported solve/expand syntax; manual discriminant derivation.",
  "Correct calculator arithmetic after completing the square; misses native tangency fit.",
  "Correct stated answer but inline prose row fails in Desmos.",
  "Correct similarity proportion; appended diagnostic parameter readout confirms 4.",
];
const assessed = records.map((r, i) => ({ ...r, index: i,
  answerCorrect: r.parsed?.answer.replace(/^b\s*=\s*/, "") === r.expected,
  engineStatus: audits.find(a => a.label.startsWith(`${i} `))?.verdict.status ?? "no_complete_method",
  practicalNative: native.has(i), practicalArithmetic: arithmetic.has(i),
  explanationIssue: misleading.has(i), note: notes[i],
}));
const percentile = (xs: number[], p: number) => [...xs].sort((a,b) => a-b)[Math.max(0, Math.ceil(xs.length*p)-1)];
const summary = [...new Set(records.map(r => r.model))].map(model => {
  const rows = assessed.filter(r => r.model === model), n = rows.length;
  const approved = rows.filter(r => /089-|090-/.test(r.caseId));
  const bedrock = rows.filter(r => /bedrock/.test(r.caseId));
  return { model, attempts: n, completed: rows.filter(r => r.status === "completed").length,
    answerCorrect: rows.filter(r => r.answerCorrect).length,
    syntaxClean: rows.filter(r => r.engineStatus === "clean").length,
    practicalNative: rows.filter(r => r.practicalNative).length,
    practicalCalculator: rows.filter(r => r.practicalNative || r.practicalArithmetic).length,
    approvedShortcuts: `${approved.filter(r => r.practicalNative).length}/${approved.length}`,
    bedrockWorkingProportions: `${bedrock.filter(r => r.practicalNative).length}/${bedrock.length}`,
    detectedExplanationIssues: rows.filter(r => r.explanationIssue).length,
    latencySeconds: { p50: percentile(rows.map(r => r.ms), .5)/1000, p95: percentile(rows.map(r => r.ms), .95)/1000 },
    meanReasoningTokens: rows.reduce((s,r) => s+r.usage.reasoningTokens, 0)/n,
    meanCostUsd: rows.reduce((s,r) => s+r.costUsd, 0)/n,
    totalCostUsd: rows.reduce((s,r) => s+r.costUsd, 0),
    cachedInputTokens: rows.reduce((s,r) => s+r.usage.cachedTokens, 0),
  };
});
const output = { scope: "Fixed compact text diagnostic: identical prompts per model pair; Low/priority, 1800 output cap, serial calls. No production pipeline, image inference, or live conditional escalation. Percentiles include incomplete attempts; nearest-rank p95 equals maximum for eight attempts. Semantic grades are agent-reviewed, not independent human gold.", summary, records: assessed };
writeFileSync("evals/reports/evidence/shortcut-probe-v2-20261026-summary.json", JSON.stringify(output, null, 2));
console.log(JSON.stringify(summary, null, 2));
