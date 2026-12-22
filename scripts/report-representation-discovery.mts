/** Free replay and calculator-plan preparation for representation discovery. Never calls AI. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { desmosNativePlan } from "../src/lib/desmos-native-plans";
import { readdirSync } from "node:fs";
import { normalizeDesmosExpressions } from "../src/lib/desmos-latex";

const root = ".solveplot-debug/representation-discovery-20261106";
const previous = ".solveplot-debug/discovery-workflow-20261106";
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
  const frozen = JSON.parse(readFileSync(`${previous}/${phase}-requests.json`, "utf8")) as { requests: { id: string; hash: string; body: { input: unknown } }[] };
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
writeFileSync(`${root}/model-plans.json`, JSON.stringify({ label: "historical-model-candidates-replayed-after-representation-update", fullResults: plans }, null, 2));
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
    const raw = candidatesResponseSchema.safeParse(c.output);
    return { caseId: r.caseId, modelPreference: raw.success ? raw.data.preferredTechniqueId : null, proposed: raw.success ? raw.data.candidates.map(m => m.techniqueId) : [], selectionWithoutRepairs: selection(c.output, current, false), before, after, unchanged: JSON.stringify(before) === JSON.stringify(after) };
  })) };
});
const report = {
  scope: "All model outputs below are PREVIOUSLY recorded requests, replayed through the immediately preceding and current selection code. They do not measure discovery under the new prompt. No current live candidate was returned; both new baseline requests timed out. No explanation regeneration or image test is included.",
  historicalUsageUsd: Number(records.reduce((sum, r) => sum + (r.costUsd ?? 0), 0).toFixed(6)), records, replays,
};
writeFileSync(`${evidence}/representation-discovery-20261106-replay.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ historicalUsageUsd: report.historicalUsageUsd, records: records.map(r => ({ phase: r.phase, id: r.id, modelPreference: r.modelPreference, selected: "winner" in r.currentSelectionWithoutFamilyRepair ? r.currentSelectionWithoutFamilyRepair.winner : r.currentSelectionWithoutFamilyRepair })), replays: replays.map(r => ({ source: r.source, missing: r.missing, attempts: r.attempts, calls: r.calls?.length, changed: r.calls?.filter(c => !c.unchanged).length })) }, null, 2));

// Authored controls and existing evaluation references are kept distinct from
// the original model outputs above. No authored row is credited to a model.
const referenceRows: { id: string; provenance: string; answer: string; rows: string[] }[] = [];
const add = (id: string, provenance: string, answer: string, rows: string[]) => {
  referenceRows.push({ id, provenance, answer, rows });
  plans.push({ id, result: { ok: true, methods: [{ techniqueId: "authored-audit", rows: normalizeDesmosExpressions(rows.map(latex => ({ latex, purpose: "", slider: null }))), answerState: null }] } });
};
for (const [a,b,c,power,expected,roots] of [
  [24,60,24,2,2,[-2,-0.5]], [18,78,24,4,3,[-4,-1/3]], [6,13,6,3,6,[-1.5,-2/3]],
] as const) {
  const id = `authored-${a}-${b}-${c}-power${power}`;
  const q = `For positive integers k, a, b, c, and d, suppose ${a}x^${power*2}+${b}x^${power}+${c}=k(ax^${power}+b)(cx^${power}+d). What is the minimum possible value of ab?`;
  add(`${id}-graph`, "Agent-authored reduced graph; answer requires primitive-factor interpretation and exact minimum proof", String(expected), [`y=${a}x^2+${b}x+${c}`]);
  add(`${id}-root-diagnostics`, "Separate diagnostic rows, not student/model-generated root discovery", "0,0", [`f(x)=${a}x^2+${b}x+${c}`, `f([${roots.join(",")}])`]);
  add(`${id}-native-search`, "Existing exact family fallback; deterministic, not model discovery", String(expected), desmosNativePlan(q)!.candidate.rows.map(r=>r.latex));
  add(`${id}-gcd-experiment`, "Agent-authored alternative: roots supplied as if clicked; rational-root denominator theorem and numerical rounding need justification", String(expected), [`r=[${roots.join(",")}]`, `b_1=\\operatorname{round}(-${a}r)`, `g_1=\\gcd(${a},b_1)`, `\\min((${a}/g_1)(b_1/g_1))`]);
}
add("supplied-576-pair-method", "User-transcribed method; raw generating response unavailable", "2", [
  "P=[p\\operatorname{for}p=[1...24],q=[1...24]]", "Q=[q\\operatorname{for}p=[1...24],q=[1...24]]", "A=PQ", "\\min(A[24(P/Q+Q/P)=60])",
]);
add("continuous-factor-fit-control", "Authored rejected extremum control: a continuous fit cannot establish the smallest integer ab", "Not a certified minimum", ["L=[1,2,3]", "24L^2+60L+24\\sim k(aL+b)(cL+d)", "ab"]);
const referencePrefixes=["005", "016", "017", "020", "030", "031", "072", "079", "089", "090", "100", "102"];
for (const prefix of referencePrefixes) {
  const name = readdirSync("evals/problems").find(n=>n.startsWith(prefix+"-"))!;
  const value = JSON.parse(readFileSync(`evals/problems/${name}`,"utf8"));
  add(`existing-reference-${name.replace(/\.json$/, "")}`, `Existing ${value.source} reference, not a newly sourced question or new model response; original provenance retained in evaluation file`, value.correctAnswer, value.goldRows);
}
writeFileSync(`${root}/all-plans.json`, JSON.stringify({ label: "representation-discovery: historical model rows, authored experiments, existing references (distinguished by label)", fullResults: plans }, null, 2));
writeFileSync(`${evidence}/representation-discovery-20261106-reference-plans.json`, JSON.stringify({ scope: "Authored alternatives and existing evaluation references, never model discovery. Engine acceptance alone cannot prove the transformations or minima.", plans: referenceRows }, null, 2));

// Independent bounded exact audit over ALL positive k,a,b,c,d. This certificate
// is for authored controls only, not an additional production family repair.
function certificate(A: number, B: number, C: number) {
  const gcd = (a: number,b: number): number => b ? gcd(b,a%b) : a;
  const solutions=[];
  for(let k=1;k<=Math.min(A,C);k++) {
    if(A%k || C%k) continue;
    for(let a=1;a<=A/k;a++) {
      if((A/k)%a) continue;
      for(let b=1;b<=C/k;b++) {
        if((C/k)%b) continue;
        const c=A/(k*a),d=C/(k*b);
        if(k*(a*d+b*c)===B) solutions.push({k,a,b,c,d,ab:a*b});
      }
    }
  }
  const primitiveFactors = [...new Set(solutions.map(s=>`${s.a/gcd(s.a,s.b)},${s.b/gcd(s.a,s.b)}`))].map(s=>s.split(",").map(Number));
  return { A,B,C,positiveIntegerFactorizations:solutions.length, primitiveFactors, minimum:Math.min(...solutions.map(s=>s.ab)), witness:solutions.reduce((best,s)=>s.ab<best.ab?s:best,solutions[0]) };
}
const liveJournal = JSON.parse(readFileSync(`${root}/before-journal.json`,"utf8"));
writeFileSync(`${evidence}/representation-discovery-20261106-verification.json`, JSON.stringify({
  authoredExactCertificates: [[24,60,24],[18,78,24],[6,13,6]].map(([a,b,c])=>certificate(a,b,c)),
  freshInference: { note: "Both current baseline calls timed out without returned output/usage. No after inference, quality score, measured discovery gain or completed-inference latency is available. Failed-call elapsed times include input counting. Reservations are retained, not booked as zero cost.", records: liveJournal.records, budget: liveJournal.budget },
  productionChanges: { model:"gpt-6.1-terra", reasoning:"low", newUnconditionalModelCalls:0, exactQuestionRepairAdded:false, techniqueHierarchyAdded:false, libraryCount:79, deployment:false },
},null,2));
