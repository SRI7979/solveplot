import assert from "node:assert/strict";
import { test } from "node:test";
import { parallelLinesPlan, proveParallelLines } from "../src/lib/parallel-lines-plan";
import { integerMiddleMaximumPlan } from "../src/lib/integer-middle-maximum";
import { repairDesmosNativePlans, repairCachedDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { presentMethod, validateExplanationQuality } from "../src/lib/method-presentation";
import { explanationSchema, type CacheEntry } from "../src/lib/solve-cache";
import { candidatesResponse, paperCandidate } from "./method-fixtures";

// User-supplied screenshots, November 17, 2026; answers independently checked.
const parallel = "-(2/19)rx+s/8=14-(7/57)x. In the given equation, r and s are constants. The equation has no solution. What is the value of r?";
const maximum = "34z^14+bz^7+70. In the given expression b is a positive integer. If qz^7+r is a factor of the expression, where q and r are positive integers, what is the greatest possible value of b?";
const select = (question: string, answer: string) => selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([paperCandidate({ techniqueId: "elimination", answer })], { question }))));

test("two-constant no-solution repair selects derivative regression over elimination", () => {
  const proof = proveParallelLines(parallel)!;
  assert.equal(proof.answer, "7/6");
  assert.deepEqual(proof.nuisance, {name:"s", sample:0, excluded:"112"});
  const plan = parallelLinesPlan(parallel)!;
  const selection = select(parallel, "7/6");
  const winner = selection.methods.find(method => method.id === selection.winnerId)!;
  assert.equal(winner.techniqueId, "derivative-regression", JSON.stringify(selection));
  assert.equal(winner.rejected, null);
  assert.equal(winner.rows.length, 4);
  assert.equal(winner.rows.filter(row => /^y=/.test(row.latex)).length, 0);
  explanationSchema.parse(plan.explanation);
  validateExplanationQuality(winner, plan.explanation, true);
  assert.match(plan.explanation.readAnswer!, /not determine s/);
});

test("offset-only proof handles changed numbers, signs, names and the zero-coincidence case", () => {
  assert.equal(proveParallelLines(parallel.replace("7/57", "10/57"))?.answer, "5/3");
  assert.equal(proveParallelLines(parallel.replace("14-", "0-"))?.nuisance?.sample, 1);
  assert.equal(proveParallelLines(parallel.replace("+s/8", "-s/8"))?.nuisance?.excluded, "-112");
  const renamed = parallel.replace(/\br\b/g, "p").replace("rx", "px");
  assert.equal(proveParallelLines(renamed)?.answer, "7/6");
  const latex = String.raw`-\frac{2}{19}rx+\frac{s}{8}=14-\frac{7}{57}x. In the given equation, r and s are constants. The equation has no solution. What is the value of r?`;
  for (const question of [latex, parallel.replace("14-", "0-"), renamed]) {
    const selection = select(question, "7/6");
    assert.equal(selection.methods.find(m => m.id === selection.winnerId)?.techniqueId, "derivative-regression");
  }

  for (const question of [parallel+" Also s>200.", parallel.replace("s/8", "sx/8"), parallel.replace("s/8", "s^2/8"), parallel.replace("rx", "rx^2"), parallel.replace("no solution", "infinitely many solutions"), parallel.replace("r and s", "r and r")]) assert.equal(proveParallelLines(question), null, question);
});

test("greatest middle coefficient uses one AC+1 row, including renamed variables and powers", () => {
  for (const [question, answer] of [[maximum,"2381"], [maximum.replaceAll("z^14", "x^2").replaceAll("z^7", "x"),"2381"], [maximum.replace("34z^14+bz^7+70", "12z^14+bz^7+35"),"421"], [maximum.replaceAll("z^14", "x^6").replaceAll("z^7", "x^3"),"2381"]]) {
    const plan = integerMiddleMaximumPlan(question)!;
    assert.equal(plan.candidate.answer, answer);
    const selection = select(question, answer);
    const winner = selection.methods.find(method => method.id === selection.winnerId)!;
    assert.equal(winner.techniqueId,"calculator-arithmetic",JSON.stringify(selection));
    assert.equal(winner.rejected,null);
    assert.equal(winner.rows.length,1);
    explanationSchema.parse(plan.explanation);
    validateExplanationQuality(winner,plan.explanation,true);
  }
});

test("shortcut bound agrees with exhaustive positive-integer factorizations", () => {
  for (let a=1; a<=20; a++) for (let c=1; c<=20; c++) {
    let greatest=0;
    for (let p=1; p<=a; p++) if (a%p===0) for(let q=1; q<=c; q++) if(c%q===0) greatest=Math.max(greatest,p*(c/q)+q*(a/p));
    const question=maximum.replace("34z^14+bz^7+70",`${a}z^14+bz^7+${c}`);
    assert.equal(Number(integerMiddleMaximumPlan(question)?.candidate.answer),greatest);
  }
});

test("shortcut refuses missing integer conditions, extra restrictions, wrong powers and minimums",()=>{
  for(const question of [maximum+" Also q>1.",maximum.replace("positive integers", "positive constants"),maximum.replace("positive integer.","positive number."),maximum.replace("z^14", "z^13"),maximum.replace("greatest", "least"),maximum.replace("+70", "-70"),maximum.replace("34z", "3.4z"),maximum.replace("qz^7", "qz^6")]) assert.equal(integerMiddleMaximumPlan(question),null,question);
});

test("recognized cached and saved math-first answers are repaired without regeneration",()=>{
  for(const [question,answer] of [[parallel,"7/6"],[maximum,"2381"]]) {
    const selection=select(question,answer);
    const entry:CacheEntry={version:1,cacheKey:"family",promptConfigVersion:"test",question,choices:null,structure:null,methods:selection.methods,winnerId:selection.winnerId,modelPreference:null,retryOf:null,createdAt:""};
    const repaired=repairCachedDesmosNativePlans(entry);
    assert.match(repaired.winnerId,/native/);
    const old=selection.methods.find(m=>m.techniqueId==="elimination")!;
    const solution=presentMethod(entry,old,{why:"Solve by hand.",purposes:[],steps:["Use algebra."],readAnswer:answer,handMath:"Elimination."});
    const saved=repairSavedNativeSolution(solution);
    assert.equal(saved.expressions.length,question===parallel?4:1);
    assert.equal(saved.answer,answer);
  }
});
