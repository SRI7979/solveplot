import test from "node:test";
import assert from "node:assert/strict";
import { candidateSchema, candidatesResponseSchema, methodSchema, selectMethods } from "../src/lib/strategy-selection";
import { certifyGraphPointData, pointSubstitutionBurden } from "../src/lib/graph-point-data";
import { packDataTables, dataTableSchema, tableText } from "../src/lib/desmos-data-table";
import { calculatorPayload } from "../src/lib/desmos-preflight";
import { rowSignature } from "../src/lib/method-scoring";
import { contextFromSolution, savedTrickFrom, tutorInput, verifySelection } from "../src/lib/tutor";
import { provisionalSolution } from "../src/lib/technique-selection-ui";
import { validateExplanationQuality } from "../src/lib/method-presentation";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { solutionSchema } from "../src/lib/solver-schema";
import { candidatesResponse, explanation, graphCandidate } from "./method-fixtures";

export const question = "(1/2)x+(1/3)y=1/6\nax+y=c\nThe system has infinitely many solutions. Find a.";
export const tableCandidate = candidateSchema.parse(graphCandidate({
  techniqueId: "parameter-regression", strategy: 61, rung: 4,
  rows: ["(1/2)x+(1/3)y=1/6", "x_{1}=[0,0.333333333333]", "y_{1}=[0.5,0]", "ax_{1}+y_{1}~c", "a"].map(latex => ({ latex, slider: null })),
  answer: "1.5", result: { type: "numeric", row: 5, relatedRows: [2,3,4], value: 1.5, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "Read a after rows 2, 3 and 4." },
  studentWork: { algebraSteps: [], factsRequired: [] },
}));

test("exact copied intercepts restore fractions, preserve provenance, and determine the fitted coefficient", () => {
  const checked = certifyGraphPointData(question, tableCandidate);
  assert.equal(checked.candidate.rows[1].latex, "x_{1}=[0,1/3]");
  assert.equal(checked.candidate.rows[2].latex, "y_{1}=[1/2,0]");
  assert.equal(checked.candidate.answer, "3/2");
  assert.match(checked.evidence!, /internal exact check/);
  assert.deepEqual(checked.verifiedRows, [2,3]);
  assert.ok(certifyGraphPointData(question, { ...tableCandidate, answer: "2" }).issue);
});

test("exact data provenance transfers across coefficients and signs without a family plan", () => {
  for (const [graph, xs, ys, answer] of [
    ["(2/5)x+(3/7)y=6/35", "0,3/7", "2/5,0", "14/15"],
    ["-3x+2y=7", "0,-7/3", "7/2,0", "-3/2"],
    ["4x-5y=9", "0,9/4", "-9/5,0", "-4/5"],
  ]) {
    const c = { ...tableCandidate, answer, result: { ...tableCandidate.result, value: null }, rows: tableCandidate.rows.map(r => ({ ...r })) };
    c.rows[0].latex=graph; c.rows[1].latex=`x_{1}=[${xs}]`; c.rows[2].latex=`y_{1}=[${ys}]`;
    const checked=certifyGraphPointData(`${graph}\nax+y=c\nInfinitely many solutions. Find a.`, c);
    assert.equal(checked.candidate.answer,answer); assert.ok(checked.evidence);
  }
});

test("no invented exactness for measurements, wrong points, coincident points, nonlinear graphs or missing source", () => {
  assert.equal(certifyGraphPointData(`Approximate measured data: ${question}`,tableCandidate).evidence,undefined);
  for (const [index,latex] of [[1,"x_{1}=[0,0.333]"] as const,[1,"x_{1}=[0,0]"] as const,[0,"x^2+y=1"] as const]) {
    const c={...tableCandidate,rows:tableCandidate.rows.map((r,i)=>i===index?{...r,latex}:r)};
    assert.equal(certifyGraphPointData(question,c).evidence,undefined);
  }
  assert.equal(certifyGraphPointData("Find a.",tableCandidate).evidence,undefined);
  const nonlinear={...tableCandidate,rows:tableCandidate.rows.map(r=>({...r,latex:r.latex.replace("ax_{1}+y_{1}~c","ax_{1}^2+y_{1}~c")}))};
  const checked=certifyGraphPointData(question.replace('ax+y=c','ax^2+y=c'),nonlinear);
  assert.equal(checked.candidate.answer,"1.5", "two points cannot certify a nonlinear identity or an exact answer");
});

test("table packing follows validation, remaps readouts, survives storage and inserts an actual native table", () => {
  const selection=selectMethods(candidatesResponseSchema.parse(candidatesResponse([tableCandidate],{question})));
  const method=selection.methods[0];
  assert.equal(method.rejected,null);
  assert.equal(method.answer,"3/2");
  assert.equal(method.rows.length,4);
  assert.equal(method.result.row,4);
  assert.deepEqual(method.result.relatedRows,[2,3]);
  assert.equal(method.result.detail,"Read a after rows 2, 3.");
  assert.equal(method.cost.derivationSteps,0);
  const stored=methodSchema.parse(JSON.parse(JSON.stringify(method)));
  assert.equal(stored.rows[1].table?.columns[1].values[0],"1/2");
  const payload=calculatorPayload(stored.rows,null);
  assert.equal(payload.items[1].type,"table");
  assert.equal(payload.items[1].columns?.[1].latex,"y_{1}");
  const changed=structuredClone(stored.rows);changed[1].table!.columns[1].values[0]="2";
  assert.notEqual(rowSignature(stored.rows),rowSignature(changed));
  assert.notEqual(payload.key,calculatorPayload(changed,null).key);
});

test("packing does not hide a list readout or merge computed/mismatched data", () => {
  const checked=certifyGraphPointData(question,tableCandidate).candidate;
  assert.equal(packDataTables(checked.rows,{...checked.result,row:2}).rows.length,5);
  for(const latex of ["y_{1}=[1,2,3]","y_{1}=[f(0),f(1)]"]) {
    const rows=checked.rows.map((r,i)=>i===2?{...r,latex}:r);
    assert.equal(packDataTables(rows,checked.result).rows.length,5);
  }
});

test("coordinate substitution burden is observable without imposing a regression hierarchy", () => {
  assert.equal(pointSubstitutionBurden([{latex:"x/2+y/3=1/6"},{latex:"[a(0)+1/2,a(1/3)+0]~[c,c]"}]),1);
  assert.equal(pointSubstitutionBurden([{latex:"[a+b,3a-b]~[2,4]"}]),0);
  assert.equal(pointSubstitutionBurden(tableCandidate.rows),0);
});


test("copied table data beats a shorter manually constructed bracket while preserving that alternative", () => {
  const bracket = candidateSchema.parse({ ...tableCandidate, techniqueId: "bracket-regression", strategy: 73,
    rows: [tableCandidate.rows[0], { latex: "[a(0)+1/2,a(1/3)+0]~[c,c]", slider: null }, { latex: "a", slider: null }],
    answer: "3/2", result: { ...tableCandidate.result, row: 3, relatedRows: [1,2] },
  });
  for (const order of [[tableCandidate, bracket], [bracket, tableCandidate]]) {
    const selected = selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse(order, { question }))));
    assert.equal(selected.winnerId, "parameter-regression");
    assert.equal(selected.methods.filter(m => !m.rejected).length, 2);
    assert.ok(selected.methods.find(m => m.techniqueId === "bracket-regression")!.cost.derivationSteps > 0);
  }
  assert.equal(pointSubstitutionBurden([{latex:"x+y=4"},{latex:"f(x)=ax+b"},{latex:"[f(0),f(1)]~[2,3]"}]),0);
  assert.equal(certifyGraphPointData(question.replace("1/6", "11/6"), tableCandidate).evidence, undefined);
});

test("table cells survive history, grounded tutor context and saved-trick copying", () => {
  const method = selectMethods(candidatesResponseSchema.parse(candidatesResponse([tableCandidate],{question}))).methods[0];
  const solution = solutionSchema.parse({status:"solved",question,choices:null,structure:null,trick:method.name,answer:method.answer,
    method:"desmos",why:"Fit the original model to two graph points.",handMath:null,steps:[],readAnswer:"Read a.",
    expressions:method.rows.map(row=>({...row,purpose:"Copy the paired graph points."})),result:method.result,answerState:null,graphBounds:null,clarification:null});
  const pending=provisionalSolution(solution,{...method,verified:false});
  assert.deepEqual(pending.expressions[1].table,method.rows[1].table,"switching methods keeps both columns while prose loads");
  assert.equal(calculatorPayload(pending.expressions,null).items[1].type,"table");
  const context=contextFromSolution(solution,"saved-id")!;
  const selection=verifySelection(context,{kind:"row",row:2})!;
  const prompt=tutorInput(context,selection,false);
  assert.match(prompt,/y_\{1\}/);assert.match(prompt,/1\/2/);assert.match(prompt,/1\/3/);
  const saved=savedTrickFrom(context,selection);
  assert.deepEqual(saved.expressions[1].table,method.rows[1].table);
  assert.equal(tableText(saved.expressions[1].table!),"x_{1}\ty_{1}\n0\t1/2\n1/3\t0");
});

test("table schema rejects invalid cells even when Desmos reports a clean parent container", () => {
  const table={columns:[{latex:"x_{1}",values:["0","1/3"]},{latex:"y_{1}",values:["1/2","0"]}]};
  assert.ok(dataTableSchema.safeParse(table).success);
  for (const value of ["unknown(","1/0","NaN","Infinity","f(0)"]) {
    const bad=structuredClone(table);bad.columns[1].values[0]=value;
    assert.equal(dataTableSchema.safeParse(bad).success,false);
  }
  const mismatch=structuredClone(table);mismatch.columns[1].values.push("2");
  assert.equal(dataTableSchema.safeParse(mismatch).success,false);
});

test("fresh explanations cannot promote a model's exact-check claim into independent evidence", () => {
  const method = selectMethods(candidatesResponseSchema.parse(candidatesResponse([tableCandidate], { question }))).methods[0];
  const prose = explanation(method.rows.length, {
    why: "Two different points determine a straight line, so fitting the original second equation to both points finds its constants.",
    purposes: method.rows.map(() => "Copy the given information into Desmos to construct the line. Next inspect its two axis intercepts."),
    handMath: "Concepts: intercepts and fitting a line to points. Manual algebra: None. Manual calculations: None. Student actions: copy paired coordinates and read the fit. Desmos: graphs the line and fits its constants.",
    readAnswer: "Read a = 1.5 under the fit. SolvePlot’s exact check confirms a = 3/2.",
  });
  assert.doesNotThrow(() => validateExplanationQuality(method, prose, true));
  const unproved = { ...method, verifiedCompletion: undefined };
  assert.throws(() => validateExplanationQuality(unproved, prose, true), /No independent exact-check certificate/);
  assert.doesNotThrow(() => validateExplanationQuality(unproved, { ...prose, readAnswer: "Read a = 1.5 under the fit. This is the requested coefficient." }, true));
});
