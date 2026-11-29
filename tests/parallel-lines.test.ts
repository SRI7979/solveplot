import assert from "node:assert/strict";
import { test } from "node:test";
import OpenAI from "openai";
import { parallelLinesPlan, proveParallelLines } from "../src/lib/parallel-lines-plan";
import { compactGraphRows } from "../src/lib/compact-graph-rows";
import { repairDesmosNativePlans, repairCachedDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { validateExplanationQuality, ExplanationError, presentMethod } from "../src/lib/method-presentation";
import { normalizeDesmosExpressions } from "../src/lib/desmos-latex";
import { calculatorPayload } from "../src/lib/desmos-preflight";
import { createMemorySolveCache, explanationSchema, type CacheEntry } from "../src/lib/solve-cache";
import { candidatesResponse, graphCandidate, explanation, providerBody } from "./method-fixtures";
import { explainMethod, type PipelineDeps } from "../src/lib/solve-pipeline";

export const systemQuestion = "4x-6y=10y+2\nty=1/2+2x\nIn the given system of equations, t is a constant. If the system has no solution, what is the value of t?";
export const equationQuestion = "3(kx+13)=(48/17)x+36. In the given equation, k is a constant. The equation has no solution. What is the value of k?";
const select = (question: string) => selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([parallelLinesPlan(question)!.candidate],{question}))));
const normalize = (rows: string[]) => normalizeDesmosExpressions(rows.map(latex=>({latex,purpose:""}))).map(row=>row.latex);

test("products retain their mathematical meaning through every pipeline normalization",()=>{
  for (const product of ["ay","ty","ab","abc","xy","a*y",String.raw`a\cdot y`,String.raw`a\times y`]) {
    const rows=["a=1",`${product}=1/2+2x`];
    const first=normalize(rows);
    assert.ok(!first[1].includes("_"), product);
    assert.deepEqual(normalize(first),first,product);
    assert.equal(calculatorPayload(first.map(latex=>({latex})),null).items[1].latex,first[1]);
  }
  assert.deepEqual(normalize(["a_y=3","a_y+x"]),["a_y=3","a_y+x"]);
  assert.deepEqual(normalize(normalize(["d*i*f*f=5"])),["d*i*f*f=5"]);
});

test("user system has the exact answer and a three-row derivative alternative with honest algebra disclosure",()=>{
  const plan=parallelLinesPlan(systemQuestion)!;
  const selection=select(systemQuestion);
  assert.equal(proveParallelLines(systemQuestion)?.answer,"8");
  const eligible=selection.methods.filter(method=>!method.rejected);
  assert.deepEqual(eligible.map(method=>method.techniqueId),["slider-parallel","derivative-regression"]);
  for (const authored of [plan,...plan.alternatives!]) {
    const method=eligible.find(method=>method.techniqueId===authored.candidate.techniqueId)!;
    assert.equal(method.rows.length,3);
    explanationSchema.parse(authored.explanation);
    validateExplanationQuality(method,authored.explanation,true);
  }
  assert.equal(eligible[0].rows[2].latex,"ay=1/2+2x");
  assert.match(plan.alternatives![0].explanation.handMath!,/isolate y/);
});

test("coefficients, signs, equation order, fractions and parameter names follow exact source algebra",()=>{
  for (const [question,answer] of [
    [systemQuestion.replace("4x","8x"),"4"],
    [systemQuestion.replace("10y","-2y"),"2"],
    [systemQuestion.replace("10y","-10y"),"-2"],
    [systemQuestion.replace(/\bt\b/g,"p").replace("ty=","py="),"8"],
    [systemQuestion.replace("ty=1/2+2x","qy=\\frac{1}{2}+2x").replace(/\bt\b/g, "q"),"8"],
    [systemQuestion.replace("4x-6y=10y+2\nty=1/2+2x","ty=1/2+2x\n4x-6y=10y+2"),"8"],
    [equationQuestion,"16/17"],
    [equationQuestion.replace("48/17","30/7"),"10/7"],
  ]) {
    assert.equal(proveParallelLines(question)?.answer,answer,question);
    assert.ok(select(question).methods.some(m=>!m.rejected && m.techniqueId==="derivative-regression"),question);
  }
});

test("fractional parallel parameters use an exact fit instead of an unreachable slider stop",()=>{
  const fractional=systemQuestion.replace("4x","12x");
  const plan=parallelLinesPlan(fractional)!;
  assert.equal(plan.candidate.answer,"8/3");
  assert.equal(plan.candidate.techniqueId,"derivative-regression");
  const one=parallelLinesPlan(systemQuestion.replace("4x","32x"))!;
  assert.equal(one.candidate.rows[0].latex,"a=2","discovery starts away from the answer");
});

test("proof declines additional constraints, nonlinear equations, degenerate lines and non-unique determinant roots",()=>{
  for (const question of [
    systemQuestion+" Also t is negative.",systemQuestion.replace("ty", "t_y"),
    systemQuestion.replace("4x","4x^2"),systemQuestion.replace("ty=1/2+2x","ty=1/2+t^2x"),
    systemQuestion.replace("ty=1/2+2x","tx=1/2+2x"),
    equationQuestion.replace("no solution","infinitely many solutions"),
  ]) assert.equal(proveParallelLines(question),null,question);
  const coincident=systemQuestion.replace("1/2+2x","-1+2x");
  assert.equal(proveParallelLines(coincident)?.distinct,false);
  assert.equal(parallelLinesPlan(coincident),null);
});

test("exact duplicate function graphs disappear and result/copy references follow surviving rows",()=>{
  const candidate=parallelLinesPlan(equationQuestion)!.candidate;
  const extra={...candidate,rows:[...candidate.rows,...candidate.rows.slice(0,2).map(row=>({...row,latex:row.latex.replace(/^[fg]\(x\)/,"y")}))],result:{...candidate.result,row:4,relatedRows:[5],detail:"Compare lines 4 and 5; read the parameter under row 3."}};
  const compact=compactGraphRows(extra);
  assert.deepEqual(compact.rows,candidate.rows);
  assert.equal(compact.result.row,1);
  assert.deepEqual(compact.result.relatedRows,[2]);
  assert.equal(compact.result.detail,"Compare lines 1 and 2; read the parameter under row 3.");
  const selection=selectMethods(candidatesResponseSchema.parse(candidatesResponse([extra],{question:equationQuestion})));
  assert.equal(selection.methods[0].rows.length,3);
  assert.equal(selection.methods[0].rejected,null);
  const restricted={...extra,rows:extra.rows.map((row,i)=>i===3?{...row,latex:row.latex+"\\{x>0\\}"}:row)};
  assert.equal(compactGraphRows(restricted).rows.length,4,"restricted graph is not an exact duplicate");
  assert.equal(compactGraphRows({...candidate,rows:[...candidate.rows,{latex:"y=3(ax+14)",slider:null,copiesRow:null}]}).rows.length,4);
});

test("known broken cached/saved methods are repaired without reusing old verdict IDs or explanations",()=>{
  const selection=select(equationQuestion);
  const method=selection.methods[0];
  const entry:CacheEntry={version:1,cacheKey:"test",promptConfigVersion:"test",question:equationQuestion,choices:null,structure:"",methods:selection.methods,winnerId:selection.winnerId,modelPreference:null,retryOf:null,createdAt:""};
  const repaired=repairCachedDesmosNativePlans(entry);
  assert.notEqual(repaired.winnerId,entry.winnerId);
  assert.equal(repaired.methods[0].rows.length,3);
  const solution=presentMethod(entry,method,parallelLinesPlan(equationQuestion)!.explanation);
  solution.expressions.push({...solution.expressions[0],latex:"y=3(ax+13)"});
  assert.equal(repairSavedNativeSolution(solution).expressions.length,3);
});

test("recognized source repairs do not retain a broken graph under a different technique label",()=>{
  const base=parallelLinesPlan(systemQuestion)!.candidate;
  const broken={...base,techniqueId:"slider-condition" as const,rows:base.rows.map(row=>({...row,latex:row.latex.replace("ay=","a_y=")}))};
  const repaired=repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([broken],{question:systemQuestion})));
  assert.deepEqual(repaired.candidates.map(c=>c.techniqueId),["slider-parallel","derivative-regression"]);
  assert.ok(repaired.candidates.every(c=>!c.rows.some(row=>row.latex.includes("a_y"))));
});

test("an explanation that admits a broken row is rejected as method evidence, not a prose-quality retry",()=>{
  const method=select(systemQuestion).methods[0];
  assert.throws(()=>validateExplanationQuality(method,explanation(3,{purposes:["Copy the equation.","Copy the other equation.","This row uses a_y, a single variable with subscript y, rather than a multiplied by y. It therefore does not connect the second equation to the slider a. The intended entry needs a times y in place of a_y."]})),(e:unknown)=>e instanceof ExplanationError && e.stage==="method_invalid");
  const normal=selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate()]))).methods[0];
  assert.doesNotThrow(()=>validateExplanationQuality(normal,explanation(1,{purposes:["The lines do not intersect because they have equal slopes but different intercepts. Read their slopes from the graph."]})));
});

test("cached and fresh admissions invalidate the method instead of retrying prose or publishing fallback",async()=>{
  for(const cached of [false,true]) {
    const cache=createMemorySolveCache();let calls=0;
    const selection=selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate()])));
    const method=selection.methods[0];
    const entry:CacheEntry={version:1,cacheKey:"invalid-method",promptConfigVersion:"test",question:selection.question,choices:null,structure:null,methods:selection.methods,winnerId:method.id,modelPreference:null,retryOf:null,createdAt:""};
    const invalid=explanation(1,{purposes:["This row does not represent the original equation. The correct entry needs multiplication instead of a subscript."]});
    if(cached) await cache.putExplanation(entry.cacheKey,method.id,invalid);
    const deps:PipelineDeps={cache,context:{model:"test",candidateInstructions:"",version:"test"},diagnosticId:"invalid-method",tier:{priorityUnavailable:false},client:new OpenAI({apiKey:"unit-test-key",maxRetries:0,fetch:async()=>{calls++;return Response.json(providerBody(invalid));}})};
    await assert.rejects(explainMethod(deps,entry,method),(e:unknown)=>Boolean(e && typeof e==="object" && "stage" in e && e.stage==="method_invalid"));
    assert.equal(calls,cached?0:1,"must not ask another model to explain away the error");
    assert.equal((await cache.getPreflight(entry.cacheKey))[method.id]?.status,"error");
    if(!cached)assert.equal(await cache.getExplanation(entry.cacheKey,method.id),null);
  }
});

test("native derivative alternatives need no paid explanation call",async()=>{
  const selection=select(systemQuestion);
  const cache=createMemorySolveCache();
  const entry:CacheEntry={version:1,cacheKey:"parallel",promptConfigVersion:"test",question:systemQuestion,choices:null,structure:null,methods:selection.methods,winnerId:selection.winnerId,modelPreference:null,retryOf:null,createdAt:""};
  const deps:PipelineDeps={cache,context:{model:"test",candidateInstructions:"",version:"test"},diagnosticId:"parallel",tier:{priorityUnavailable:false},client:new OpenAI({apiKey:"unit-test-key",maxRetries:0,fetch:async()=>{throw new Error("No paid calls allowed");}})};
  for(const method of selection.methods.filter(m=>!m.rejected)) {
    const result=await explainMethod(deps,entry,method);
    assert.equal(result.source,"cache");
    assert.equal(result.solution.expressions.length,3);
  }
});
