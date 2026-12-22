/** Free aggregation of the frozen calls, real-engine checks and offline replay. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { costUsd, rateFor } from "../src/lib/model-pricing";

const load=(file:string)=>JSON.parse(readFileSync(file,"utf8"));
const capture=load("evals/results/weaponized-regression-20261105.json");
const engine=load("evals/reports/evidence/weaponized-regression-20261105-desmos.json");
const selection=load("evals/reports/evidence/weaponized-regression-20261105-selection.json");
type Check={label:string;verdict:{status:string;evaluations:Record<string,{type:string;value:unknown}|null>}};
const checks=engine.audit as Check[];
const check=(id:string)=>{const found=checks.find(c=>c.label.startsWith(id+" #"));assert.ok(found,id);return found;};
const reviews:Record<string,{effort:string;explanation:string;scope:string}>={
  "gpt-6.1-terra-low":{
    effort:"High setup burden: derive d, normalize a, replace b by the ratio coordinate, solve the intercept condition for c, and substitute into f(0) before graphing.",
    explanation:"Compact and mathematically sound endpoint argument, but most construction is in the justification rather than beginner student steps.",
    scope:"The selected endpoint satisfies all original conditions. The full ray includes the canceled-pole case b/a=-7; it is a necessary bound, not an exact feasible-set graph.",
  },
  "gpt-6-luna-low":{
    effort:"The inequality giving the answer has already been derived before the ray is drawn. The calculator mainly visualizes the known bound; the mapping of graph x to a coefficient is implicit.",
    explanation:"Correct bound and endpoint coefficients, but claims the numerator at 5 is 15 instead of -15. Both are nonzero, so the sign mistake does not change the answer.",
    scope:"The endpoint is feasible; the ray includes graph x=7 (ratio -7), which cancels the asymptote. It is not the exact feasible set.",
  },
  "gpt-6-luna-medium":{
    effort:"Student steps explicitly require normalization, substitution and deriving c=4+2x. The second row uses unexplained derived constants -3 and 7 to check feasibility.",
    explanation:"Correct global bound and feasible endpoint, with more explicit algebra than Low, but still misses the requested low-math workflow.",
    scope:"The endpoint satisfies all original conditions. The graphed necessary inequality also includes ratio -7, which would cancel the asymptote.",
  },
};
type Call={model:string;effort:string;skipped?:string;actualModel?:string;appliedTier?:string;costUsd?:number;ms?:number;parsed?:{answer:string;rows:string[];readoutRow:number};usage?:{inputTokens:number;cachedTokens:number;outputTokens:number;reasoningTokens:number;totalTokens:number}};
const configurations=(capture.records as Call[]).map(call=>{
  if(call.skipped) return call;
  const id=`${call.model}-${call.effort}`,audit=check(id);
  assert.equal(audit.verdict.status,"clean");
  assert.equal(costUsd(call.usage!,rateFor(call.actualModel!,call.appliedTier).rate),call.costUsd);
  assert.equal(call.parsed!.answer,"-2");
  assert.equal(audit.verdict.evaluations[String(call.parsed!.readoutRow)],null,"Graph-only answer is not a checked numeric readout");
  return {...call,review:reviews[id],correctAnswer:true,preferredFitDiscovered:false,excellentAlternativeDiscovered:false,
    engineClean:true,rowCount:call.parsed!.rows.length,claimedAnswerReadout:-2,actualScalarAnswerReadout:null,
    additionalScalarCheck:audit.verdict.evaluations["2"]?.value??null,
    visibleOutputTokens:call.usage!.outputTokens-call.usage!.reasoningTokens};
});
for(const variant of selection.variants){
  const audit=check(variant.id); assert.equal(audit.verdict.status,"clean");
  assert.equal(audit.verdict.evaluations["3"]?.value,variant.answer);
}
const fitted=check("gold-diagnostic-parameters").verdict.evaluations;
assert.deepEqual([fitted["4"]?.value,fitted["5"]?.value,fitted["6"]?.value],[2,0,-10]);
const report={date:"2026-11-05",promptHash:capture.promptHash,outputCap:capture.outputCap,
  reviewBasis:"Agent-reviewed single-question outputs. Syntax, numeric readout, global proof, student effort and discovery are separate; no statistical reliability score.",
  configurations,totalCostUsd:Number((capture.records as Call[]).reduce((s,c)=>s+(c.costUsd??0),0).toFixed(6)),budget:capture.budget,
  remainingUsd:Number((5-capture.budget.accountedUsd).toFixed(6)),
  engine:{clean:checks.filter(c=>c.verdict.status==="clean").length,total:checks.length,nativeAnswers:selection.variants.map((v:{answer:number})=>v.answer),fittedGold:{b:2,c:0,d:-10},
    note:"11 batches: 3 unmodified model plans after normal LaTeX normalization, 6 authored fits, 1 reconstructed screenshot graph and 1 diagnostic parameter-readout extension. Not 11 independent model tests."},
  replays:selection.cohorts.map((c:{source:string;attempts:{calls:{unchanged:boolean|null}[]}[]})=>({source:c.source,attempts:c.attempts.length,calls:c.attempts.flatMap(a=>a.calls).length,changed:c.attempts.flatMap(a=>a.calls).filter(x=>x.unchanged===false).length})),
  limitations:"Compact text requests before code changes, no full production library/schema/ranking/explanation or image test. No post-change inference. Screenshot candidate was reconstructed. No deployment or model switch."};
writeFileSync("evals/reports/evidence/weaponized-regression-20261105-summary.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({cost:report.totalCostUsd,remaining:report.remainingUsd,engine:report.engine,replays:report.replays},null,2));
