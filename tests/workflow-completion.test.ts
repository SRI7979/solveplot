import assert from "node:assert/strict";
import test from "node:test";
import { zodTextFormat } from "openai/helpers/zod";
import { candidatesResponseSchema, methodSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { integerFactorMinimumProblem, verifyFactorMinimum } from "../src/lib/factor-minimum-verification";
import { completionIssue, type WorkflowCompletion } from "../src/lib/workflow-completion";
import { explanationInput } from "../src/lib/method-presentation";
import type { CacheEntry } from "../src/lib/solve-cache";
import { candidatesResponse, graphCandidate } from "./method-fixtures";

const question = (A=24,B=60,C=24,p=2,v="x") => `For positive integers k, a, b, c, and d, suppose ${A}${v}^${2*p}+${B}${v}^${p}+${C}=k(a${v}^${p}+b)(c${v}^${p}+d). What is the minimum possible value of ab?`;
const completion = (a=1,b=2,c=24,d=12,k=1): WorkflowCompletion => ({
  answerBridge: `At b=${b}, the original-factor fit returns c=${c} and d=${d}. With a=${a} and k=${k}, read ab=${a*b}. Check all fitted coefficients are positive integers.`,
  verification: "The candidate witness reproduces the printed identity exactly. An exact coefficient/divisibility check excludes every smaller positive integer product; one numerical fit alone is not that proof.",
  witness: Object.entries({a,b,c,d,k}).map(([symbol,value])=>({symbol,value})), unresolved: [],
});
const fit = (A=24,B=60,C=24,p=2,b=2,c=24,d=12) => graphCandidate({
  techniqueId:"identity-regression", strategy:19, rung:4,
  rows:[{latex:"b=1",slider:{min:1,max:10,step:1}}, {latex:"x_1=[0,1,2]",slider:null},
    {latex:`${A}x_1^${2*p}+${B}x_1^${p}+${C}\\sim(x_1^${p}+b)(cx_1^${p}+d)`,slider:null},{latex:"b",slider:null}],
  answer:String(b), answerState:{param:"b",value:b},
  result:{type:"numeric",row:4,relatedRows:[3],value:b,listIndex:null,answerFrom:"value",choiceLabel:null,detail:"Read b when the original factor fit matches with positive integer coefficients; a=k=1."},
  completion:completion(1,b,c,d), studentWork:{algebraSteps:[],factsRequired:[]},
  cost:{derivationSteps:0,oneOffFacts:0,newPrimitives:0,setupConstructions:0,manualIterations:1},
});
const select = (candidate: ReturnType<typeof graphCandidate>, q=question()) => selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate],{question:q})));

test("unfinished answer bridges fail across families; legacy parsing is not certification", () => {
  for(const techniqueId of ["intercept-read","parameter-regression","answer-choice-list"] as const) {
    const candidate=graphCandidate({techniqueId,completion:{...completion(),unresolved:["Still need to turn this output into the requested value"]}});
    assert.throws(()=>select(candidate,"Find the positive root of x²=9"),/incomplete-workflow/);
  }
  assert.equal(completionIssue(null),null);
  assert.match(completionIssue({...completion(),witness:[{symbol:"a",value:1},{symbol:"a",value:2}]})!,/more than once/);
  const schema=zodTextFormat(candidatesResponseSchema,"candidates").schema as {properties:{candidates:{items:{required:string[]}}}};
  assert.ok(schema.properties.candidates.items.required.includes("completion"));
});

test("a candidate-supplied witness is checked exactly over all smaller products, including nonmonic factors", () => {
  assert.equal(verifyFactorMinimum(question(),completion(),2)?.minimum,2);
  assert.equal(verifyFactorMinimum(question(18,78,24,4),completion(3,1,6,24),3)?.minimum,3);
  assert.equal(verifyFactorMinimum(question(18,78,24,4),completion(1,4,18,6),4),null,"a valid monic fit at 4 misses the nonmonic minimum 3");
  assert.equal(verifyFactorMinimum(question(6,13,6,3),completion(2,3,3,2),6)?.minimum,6);
  assert.equal(verifyFactorMinimum(question(),completion(1,2,2,1,12),2)?.minimum,2,"equivalent scaled integer witness");
  for(const bad of [completion(1,1,24,24),completion(1,2,24,11),completion(1,2,24,-12),completion(1,2,24,12,0)]) assert.equal(verifyFactorMinimum(question(),bad,2),null);
  assert.equal(verifyFactorMinimum(question(),completion(),3),null);
});

test("extra conditions, continuous domains, wrong powers, and different objectives are not silently dropped", () => {
  for(const q of [question()+" Also a>1.",question().replace("positive integers","positive numbers"),question().replace("minimum","maximum"),question().replace("value of ab","value of a+b"),question().replace("24x^4","24x^6"),question().replace("24x^4","201x^4")]) assert.equal(integerFactorMinimumProblem(q),null,q);
  assert.ok(integerFactorMinimumProblem(question(6,25,4,3,"z")));
  assert.ok(integerFactorMinimumProblem("24x⁴+60x²+24 has factors in the form k(ax²+b)(cx²+d), where a, b, c, d, and k are positive integers. Find the smallest possible ab."));
});

test("original-factor fit survives repairs and beats the costly search without a technique priority", () => {
  for(const [A,B,C,p,b,c,d,v] of [[24,60,24,2,2,24,12,"x"],[6,25,4,3,4,6,1,"z"]] as const) {
    const q=question(A,B,C,p,v), candidate=fit(A,B,C,p,b,c,d);
    const raw=candidatesResponseSchema.parse(candidatesResponse([candidate],{question:q}));
    const repaired=repairDesmosNativePlans(raw);
    assert.ok(repaired.candidates.some(c=>c.techniqueId==="identity-regression"));
    for(const candidates of [repaired.candidates,[...repaired.candidates].reverse()]) {
      const selected=selectMethods({...repaired,candidates});
      assert.equal(selected.winnerId,"identity-regression");
      const winner=selected.methods[0];
      assert.match(winner.verifiedCompletion!,/Server exact check/);
      assert.equal(winner.rows[0].latex,"b=1","no answer-seeding repair");
      assert.deepEqual(methodSchema.parse(JSON.parse(JSON.stringify(winner))).completion,candidate.completion);
    }
  }
});

test("a correct witness does not excuse a wrong, underdetermined, or poorly sampled fit", () => {
  for(const change of [
    (c:ReturnType<typeof fit>)=>{c.rows[2].latex=c.rows[2].latex.replace("+60","+61");},
    (c:ReturnType<typeof fit>)=>{c.rows[2].latex="24x_1^4+60x_1^2+24\\sim k(ax_1^2+b)(cx_1^2+d)";},
    (c:ReturnType<typeof fit>)=>{c.rows[1].latex="x_1=[-1,0,1]";},
    (c:ReturnType<typeof fit>)=>{c.rows[0].slider={min:1,max:10,step:0.1};},
    (c:ReturnType<typeof fit>)=>{c.rows.push({latex:"c=24",slider:null});},
    (c:ReturnType<typeof fit>)=>{c.completion=null;},
  ]) { const c=fit(); change(c); assert.throws(()=>select(c),/unproven-extremum/); }
  assert.throws(()=>select(fit(18,78,24,4,4,18,6),question(18,78,24,4)),/unproven-extremum/);
});

test("a completed reduced graph remains useful but cannot conceal the factor interpretation", () => {
  const graph=graphCandidate({rows:[{latex:"y=24x^2+60x+24",slider:null}],answer:"2",
    result:{type:"visual_choice",row:1,relatedRows:[],value:null,listIndex:null,answerFrom:"reasoning",choiceLabel:null,detail:"Read the placeholder roots, then interpret the integer factors"},
    completion:{...completion(),answerBridge:"Roots -2 and -1/2 correspond to t+2 and 2t+1, where t stands for the original x². The internal check supplies scale 12, so a=1,b=2,c=2,d=1,k=12 attains ab=2. The exact exclusion of ab=1 proves the minimum.",witness:completion(1,2,2,1,12).witness},
  });
  const method=select(graph).methods[0];
  assert.equal(method.rejected,null);
  assert.ok(method.cost.derivationSteps>=2);
  assert.ok(method.cost.oneOffFacts>=1);
  const raw=candidatesResponseSchema.parse(candidatesResponse([graph,fit()],{question:question()}));
  const selected=selectMethods(repairDesmosNativePlans(raw));
  assert.equal(selected.winnerId,"identity-regression");
  assert.equal(selected.methods.find(m=>m.techniqueId==="intercept-read")?.rejected,null);
  assert.throws(()=>select({...graph,completion:null}),/incomplete-workflow/);
  assert.throws(()=>select({...graph,rows:[{latex:"y=x",slider:null}]}),/incomplete-workflow/);
});

test("explanations separate candidate claims, server proof, and the slider's visible starting state", () => {
  const selected=select(fit());
  const entry:CacheEntry={version:1,cacheKey:"completion",promptConfigVersion:"test",question:question(),choices:null,structure:null,methods:selected.methods,winnerId:selected.winnerId,modelPreference:null,retryOf:null,createdAt:""};
  const input=explanationInput(entry,selected.methods[0]);
  assert.match(input,/Candidate completion claim \(NOT observed calculator evidence\)/);
  assert.match(input,/Verified internally, independently of the calculator: Server exact check/);
  assert.match(input,/work AFTER the final row/);
  assert.match(input,/visible calculator starts from the slider row, not the answer/);
  assert.match(input,/never claim the slider automatically solved it/);
  const legacy=explanationInput(entry,{...selected.methods[0],completion:null,verifiedCompletion:undefined});
  assert.doesNotMatch(legacy,/Verified internally, independently/);
});
