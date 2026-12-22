/** Free exact-proof checks, captured-candidate replay and engine inputs. No AI calls. */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { conditionBoundaryPlan, proveConditionBoundary } from "../src/lib/condition-boundary-plan";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { normalizeDesmosExpressions } from "../src/lib/desmos-latex";
import { candidatesResponse } from "../tests/method-fixtures";
import { boundaryQuestion, boundaryVariants, boundaryScreenshotCandidate } from "../tests/condition-boundary-fixtures";

const scratch=".solveplot-debug/weaponized-regression-20261105";
mkdirSync(scratch,{recursive:true});
const supplied=candidatesResponse([boundaryScreenshotCandidate()],{question:boundaryQuestion,preferredTechniqueId:"intercept-read"});
const selected=selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(supplied)));
assert.equal(selected.methods.find(m=>m.id===selected.winnerId)!.techniqueId,"bracket-regression");
assert.ok(selected.methods.some(m=>m.techniqueId==="intercept-read" && !m.rejected));
const variants=[{id:"user-gold",question:boundaryQuestion,answer:-2},...boundaryVariants].map(variant=>{
 const proof=proveConditionBoundary(variant.question)!;
 const plan=conditionBoundaryPlan(variant.question)!;
 assert.equal(proof.answer,variant.answer);
 const selection=selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([],{question:variant.question}))));
 const winner=selection.methods.find(m=>m.id===selection.winnerId)!;
 assert.deepEqual(winner.rows.map(r=>r.latex),plan.candidate.rows.map(r=>r.latex));
 return {...variant,proof,rows:winner.rows,result:winner.result,mathScore:winner.mathScore};
});
const captured=JSON.parse(readFileSync("evals/results/weaponized-regression-20261105.json","utf8"));
const enginePlan=(id:string,rows:string[])=>({id,result:{ok:true,solution:{expressions:normalizeDesmosExpressions(rows.map(latex=>({latex,purpose:""}))),answerState:null}}});
const originalModelPlans=captured.records.filter((r:{parsed?:unknown})=>r.parsed).map((r:{model:string;effort:string;parsed:{rows:string[]}})=>enginePlan(`${r.model}-${r.effort}`,r.parsed.rows));
writeFileSync(`${scratch}/normalized-plans.json`,JSON.stringify({label:"weaponized-regression-originals-and-controls",fullResults:[
 ...originalModelPlans,...variants.map(v=>enginePlan(v.id,v.rows.map(r=>r.latex))),
 enginePlan("screenshot-graph-authored",boundaryScreenshotCandidate().rows.map(r=>r.latex)),
 enginePlan("gold-diagnostic-parameters",[...variants[0].rows.map(r=>r.latex),"b","c","d"]),
]},null,2));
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

function selectionTrace(modules:ReplayModules,candidates:ReturnType<typeof boundaryScreenshotCandidate>[]){
 try {
  const selected=modules.selectMethods(modules.candidatesResponseSchema.parse(candidatesResponse(candidates,{question:boundaryQuestion,preferredTechniqueId:"intercept-read"})));
  return selected.methods.map(m=>({technique:m.techniqueId,recommended:m.id===selected.winnerId,mathScore:m.mathScore,cost:m.cost,rejected:m.rejected}));
 } catch(error){return {error:error instanceof Error?error.message:String(error)};}
}
const both=[boundaryScreenshotCandidate(),conditionBoundaryPlan(boundaryQuestion)!.candidate];
const rawRanking={before:baseline?selectionTrace(baseline,both):null,after:selectionTrace(current,both)};
const report={rawRanking,note:"Screenshot graph is an authored reconstruction, not a recovered model candidate. Variants are agent-authored. Replays do not measure discovery or latency.",variants,
 screenshot:{before:baseline?replay(supplied,baseline):null,after:replay(supplied,current)},
 selection:selected.methods.map(m=>({technique:m.techniqueId,recommended:m.id===selected.winnerId,rows:m.rows.length,mathScore:m.mathScore,cost:m.cost,rejected:m.rejected})),cohorts};
writeFileSync(baselinePath ? "evals/reports/evidence/weaponized-regression-20261105-selection.json" : `${scratch}/selection-preview.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify({variants:variants.length,screenshot:report.screenshot,selection:report.selection,cohorts:cohorts.map(c=>({source:c.source,attempts:c.attempts.length,calls:c.attempts.flatMap((a:{calls:unknown[]})=>a.calls).length,changes:c.attempts.flatMap((a:{calls:{unchanged:boolean|null}[]})=>a.calls).filter((x:{unchanged:boolean|null})=>x.unchanged===false).length}))},null,2));
