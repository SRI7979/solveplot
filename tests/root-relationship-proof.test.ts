import assert from "node:assert/strict";
import test from "node:test";
import { proveRootRelationship } from "../src/lib/root-relationship-proof";
import { toNumber } from "../src/lib/linear-forms";
import { findDerivedConstants } from "../src/lib/desmos-latex";

const question = "Given: 32x^2+(8a+5b)x+(20a+12b)=0, where a and b are positive constants. The product of the roots is k(5a+3b). Find k.";
export function rootRows(A = 32, C = "20a+12b", a = 100, b = 100) {
  const B = 8*a+5*b, constant = C === "20a+12b" ? 20*a+12*b : 30*a+18*b;
  const p = (-B-Math.sqrt(B*B-4*A*constant))/(2*A), q = constant/(A*p);
  return [`a=${a}`,`b=${b}`,`f(x)=${A}x^2+(8a+5b)x+(${C})`,`p=${p.toFixed(9)}`,`q=${q.toFixed(9)}`,"p*q~k(5a+3b)","k"].map(latex => ({latex,purpose:""}));
}
test("approved graph-root fit has an exact constant and accurate copied coordinates", () => {
  const rows = rootRows(), proof = proveRootRelationship(question, rows);
  assert.ok(proof); assert.equal(toNumber(proof.exact), 1/8);
  assert.equal(findDerivedConstants(rows, question, null).filter(r => !proof.exemptRows.has(r.row)).length, 0);
});
test("different coefficients and permitted samples prove the relationship independently", () => {
  const proof = proveRootRelationship(question.replace("32x", "48x").replace("20a+12b", "30a+18b"), rootRows(48,"30a+18b",50,80));
  assert.ok(proof); assert.equal(toNumber(proof.exact),1/8);
});
test("reject invalid samples, duplicate roots, low precision, changed graph and hidden restrictions", () => {
  for (const [index, latex] of [[0,"a=0"],[4,rootRows()[3].latex.replace("p=","q=")],[3,"p=-38"],[2,"f(x)=32x^2+1300x+3201"],[5,"p*q~k(5a+4b)"]] as const) {
    const rows=rootRows(); rows[index]={latex,purpose:""}; assert.equal(proveRootRelationship(question,rows),null);
  }
  assert.equal(proveRootRelationship(question+" Also a<20.",rootRows()),null);
  assert.equal(proveRootRelationship(question.replace("20a+12b","20a+13b"),rootRows()),null);
});

import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate } from "./method-fixtures";
test("the full selector accepts the proved seven-row workflow", () => {
  const candidate = graphCandidate({techniqueId:"parameter-regression", rows:rootRows().map(({latex})=>({latex,slider:null,copiesRow:null})),answer:"1/8",result:{type:"numeric",row:7,relatedRows:[6],value:0.125,listIndex:null,answerFrom:"value",choiceLabel:null,detail:"The fitted k is approximately 0.125; exact relationship gives 1/8"}});
  const selected = selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate],{question})));
  assert.equal(selected.methods.length,1,JSON.stringify(selected));
  assert.ok(selected.methods[0].graphBounds!.left < -37.99);
  assert.ok(selected.methods[0].graphBounds!.right > -2.63);
});

test("an original y graph keeps its model-emitted roots and fit through selection", () => {
  const rows = rootRows().map(row => ({ ...row, latex: row.latex.replace("f(x)=", "y=") }));
  const candidate = graphCandidate({ techniqueId: "parameter-regression", rows: rows.map(({ latex }) => ({ latex, slider: null, copiesRow: null })), answer: "1/8",
    result: { type: "numeric", row: 7, relatedRows: [6], value: 0.125, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "Read k" } });
  const selected = selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate], { question })));
  assert.equal(selected.methods[0].rejected, null);
  assert.match(selected.methods[0].rows[2].latex, /^y=/);
  assert.equal(selected.methods[0].rows.length, 7);
  for (const [index, latex] of [[2, "y=32x^2+1300x+3201"], [3, "p=-38"], [3, "y=-37.99293145"]] as const) {
    const changed = structuredClone(rows); changed[index].latex = latex;
    assert.equal(proveRootRelationship(question, changed), null);
  }
});

import { compareMethods } from "../src/lib/method-scoring";
test("more copied rows beat a shorter native setup requiring student derivation", () => {
  const base = {id:"roots",techniqueId:"parameter-regression" as const,rung:3,total:7,mathScore:0,cost:{derivationSteps:0,newPrimitives:0,oneOffFacts:0,setupConstructions:0,manualIterations:0,rows:7}};
  const shorter = {...base,id:"constructed",total:6,mathScore:1,cost:{...base.cost,rows:2,derivationSteps:1}};
  assert.ok(compareMethods(base,shorter)<0);
  assert.ok(compareMethods(shorter,base)>0);
});

import { constructedRootFactors } from "../src/lib/root-relationship-proof";
test("introducing factored roots is a construction; copying the given form is not", () => {
  assert.deepEqual(constructedRootFactors("A quadratic has roots p and q",[{latex:"f(x)=32(x-p)(x-q)"}]),[0]);
  assert.deepEqual(constructedRootFactors("The roots of 32(x-p)(x-q)=0",[{latex:"f(x)=32(x-p)(x-q)"}]),[]);
  assert.deepEqual(constructedRootFactors(question,rootRows()),[]);
});
