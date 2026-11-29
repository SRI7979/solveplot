import assert from "node:assert/strict";
import test from "node:test";
import { conditionBoundaryPlan, conditionGraphBurden, proveConditionBoundary } from "../src/lib/condition-boundary-plan";
import { repairDesmosNativePlans, repairCachedDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { presentMethod, validateExplanationQuality } from "../src/lib/method-presentation";
import type { CacheEntry } from "../src/lib/solve-cache";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, explanation, graphCandidate } from "./method-fixtures";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { boundaryQuestion as question, boundaryScreenshotCandidate, boundaryVariants } from "./condition-boundary-fixtures";

const response = (candidates = [boundaryScreenshotCandidate()], q = question) => candidatesResponseSchema.parse(candidatesResponse(candidates,{question:q,preferredTechniqueId:"intercept-read"}));

test("exact original conditions produce the user-approved three-row fit and independently justified endpoint", () => {
  const proof = proveConditionBoundary(question)!;
  assert.ok(proof);
  assert.equal(proof.fittedD,-10);
  assert.equal(proof.constantSign,-1);
  assert.equal(proof.fittedB,2);
  assert.equal(proof.numeratorAtPole,-15);
  assert.equal(proof.answer,-2);
  const plan = conditionBoundaryPlan(question)!;
  assert.deepEqual(plan.candidate.rows.map(r=>r.latex),["a=-1","[2(5)+d,a(2)^2+b(2)+c,c]~[0,0,0]","b/a"]);
  const selected=selectMethods(response([plan.candidate]));
  assert.equal(selected.methods[0].rejected,null);
  assert.doesNotThrow(()=>validateExplanationQuality(selected.methods[0],plan.explanation));
  assert.match(plan.explanation.handMath ?? "",/Manual algebra: None/);
  assert.match(plan.explanation.handMath ?? "",/Manual arithmetic: None/);
  assert.match(plan.explanation.purposes[1],/boundary/);
});

test("burden is counted before row count, with the valid screenshot graph retained", () => {
  const gold=conditionBoundaryPlan(question)!.candidate;
  for (const candidates of [[gold,boundaryScreenshotCandidate()],[boundaryScreenshotCandidate(),gold]]) {
    const selected=selectMethods(response(candidates));
    const winner=selected.methods.find(m=>m.id===selected.winnerId)!;
    assert.equal(winner.techniqueId,"bracket-regression");
    assert.equal(winner.cost.derivationSteps,0);
    const graph=selected.methods.find(m=>m.techniqueId==="intercept-read")!;
    assert.equal(graph.rejected,null);
    assert.ok(graph.cost.derivationSteps>=3);
  }
  const selected=selectMethods(repairDesmosNativePlans(response()));
  assert.equal(selected.methods.find(m=>m.id===selected.winnerId)!.techniqueId,"bracket-regression");
  assert.ok(selected.methods.some(m=>m.techniqueId==="intercept-read" && !m.rejected));
  const pipeline = selectMethods(repairDesmosNativePlans(repairIntegerFactorExtremum(repairQuadraticRationalIntercept(response()))));
  assert.deepEqual(pipeline.methods.find(m=>m.id===pipeline.winnerId)!.rows, gold.rows.map(row=>({latex:row.latex,slider:row.slider})));
});

test("full-source math delimiters, changed values and sign directions are supported", () => {
  const latex=question.replace("(ax^2+bx+c)/(2x+d)","$\\frac{ax^{2}+bx+c}{2x+d}$").replace("f(0)>=0","$f(0)\\ge 0$").replace("b/a?","$\\frac{b}{a}$?");
  for (const item of [{id:"latex",question:latex,answer:-2},...boundaryVariants]) {
    const proof=proveConditionBoundary(item.question);
    assert.ok(proof,item.id);
    assert.equal(proof.answer,item.answer,item.id);
    const plan=conditionBoundaryPlan(item.question)!;
    const selected=selectMethods(response([plan.candidate],item.question));
    assert.equal(selected.methods[0].rejected,null,item.id);
    assert.doesNotThrow(()=>validateExplanationQuality(selected.methods[0],plan.explanation),item.id);
    // Independent numeric control of the proven half-line, not the proof:
    // positive scaling leaves the ratio, intercept and function sign intact.
    for (const scale of [0.5,1,3]) for (const distance of [0,1,12]) {
      const a:number=proof.scale*scale;
      const c:number=proof.constantSign*distance*scale;
      const b:number=-(a*proof.root**2+c)/proof.root;
      const d:number=proof.fittedD;
      assert.equal(a*proof.root**2+b*proof.root+c,0,item.id);
      assert.ok(proof.inequality===">=" ? c/d>=0 : c/d<=0,item.id);
      assert.ok(proof.maximum ? b/a<=proof.answer : b/a>=proof.answer,item.id);
    }
  }
});

test("unattained, unbounded, canceled, ambiguous and extra-condition cases decline", () => {
  const invalid=[question.replace(">=",">"),question.replace(">=","<="),question.replace("greatest","least"),
    question.replace("(2,0)","(5,0)"),question.replace("(2,0)","(0,0)"),question.replace("x=5","x=0"),
    question.replace("b/a?","c/a?"),question.replace("2x+d","2x^2+d"),question.replace("ax^2+bx+c","ax^3+bx+c"),
    question.replace("constants.","constants with c<0."),question+" Also c=-1.",question.replace("opens downward","opens downward with vertex (1,4)"),
    question.replace("are constants","are integers"),question.replace("x=5","x=50000")];
  for (const q of invalid) {
    assert.equal(conditionBoundaryPlan(q),null,q);
    assert.equal(conditionGraphBurden(q,boundaryScreenshotCandidate().rows),0,q);
  }
  assert.equal(conditionGraphBurden(question,[{latex:"f(x)=(ax^2+bx+c)/(2x+d)"}]),0);
  assert.equal(conditionGraphBurden(question,[{latex:"f(x)=(ax^2+bx+c)/(2x+d)"},{latex:"y=f(x)"}]),0);
  assert.equal(conditionGraphBurden("Graph y=2x+4.",[{latex:"y=2x+4"}]),0);
});

test("a transformed graph cannot evade its construction cost through a technique label", () => {
  for (const rows of [["4+2x+y=0{y>=0}"],["y=(-4-2x)/10{y>=0}"],["y=-x{x>=2}"],["4+2x<=0"]]) {
    assert.equal(conditionGraphBurden(question,rows.map(latex=>({latex}))),3);
  }
  assert.equal(conditionGraphBurden(question,conditionBoundaryPlan(question)!.candidate.rows),0);
});

test("wrong extrema are rejected and valid alternative fits are preserved", () => {
  const bad=boundaryScreenshotCandidate(); bad.answer="2";
  assert.throws(()=>selectMethods(response([bad])),/answers-different-question/);
  const other=conditionBoundaryPlan(question)!.candidate;
  other.techniqueId="parameter-regression";
  other.rows[1].latex="[a(2)^2+b(2)+c,2(5)+d,c]~[0,0,0]";
  const repaired=repairDesmosNativePlans(response([other]));
  assert.equal(repaired.candidates.length,2);
  assert.equal(selectMethods(repaired).methods.filter(m=>!m.rejected).length,2);
});

test("History and retry caches recover the original-condition fit without a model request", () => {
  const selection=selectMethods(response()), old=selection.methods[0];
  assert.equal(old.rejected,null);
  const entry:CacheEntry={version:1,cacheKey:"boundary",promptConfigVersion:"old",question,choices:null,structure:null,methods:selection.methods,winnerId:old.id,modelPreference:"intercept-read",retryOf:null,createdAt:""};
  const saved=presentMethod(entry,old,explanation(1,{handMath:"Find d, derive the sign of c/a, then divide the intercept equation by a."}));
  for (const retryOf of [null,"retry"]) {
    const updated=repairCachedDesmosNativePlans({...entry,retryOf});
    const winner=updated.methods.find(m=>m.id===updated.winnerId)!;
    assert.equal(winner.techniqueId,"bracket-regression");
    assert.notEqual(winner.id,old.id);
    assert.equal(updated.retryOf,retryOf);
  }
  const updated=repairSavedNativeSolution(saved);
  assert.equal(updated.expressions.length,3);
  assert.equal(updated.expressions[2].latex,"b/a");
  assert.deepEqual(repairSavedNativeSolution(updated),updated);
  assert.equal(conditionBoundaryPlan("Find the zero of y=3x+2."),null);
  assert.deepEqual(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([graphCandidate()]))),candidatesResponseSchema.parse(candidatesResponse([graphCandidate()])));
});
