import assert from "node:assert/strict";
import test from "node:test";

import { ExplanationError, validateExplanationQuality } from "../src/lib/method-presentation";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, explanation, graphCandidate, paperCandidate } from "./method-fixtures";

const calculator = selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate()]))).methods[0];
const algebra = selectMethods(candidatesResponseSchema.parse(candidatesResponse([paperCandidate()]))).methods[0];
const rejectedFormat = (error: unknown) => error instanceof ExplanationError && error.stage === "explanation_quality";

test("line explanations can combine action and reason without headings or a literal 'why'", () => {
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {
    purposes: ["Graph the given equation to see where it crosses the x-axis. Those crossings give the inputs that make the expression equal zero."],
  })));
});

test("one concise paragraph allows four sentences without splitting decimal readouts", () => {
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {
    purposes: ["Copy the clicked x-value 5.20526. Put it in the first list. The ~ sign asks Desmos to find numbers that make both lists match. This gives the unknown values needed for the answer."],
  })));
  assert.throws(() => validateExplanationQuality(calculator, explanation(1, {
    purposes: ["Graph the equation. Click its crossing. Read the number. Copy that number. Use it in the next row to find the answer."],
  })), rejectedFormat);
});

test("calculator and algebra steps reject split what/why sections", () => {
  for (const text of ["What it does: Adds the values. Why it is used: Finds the total.", "Add the values to find the total.\n\nThis gives the answer."]) {
    assert.throws(() => validateExplanationQuality(calculator, explanation(1, { purposes: [text] })), rejectedFormat);
    assert.throws(() => validateExplanationQuality(algebra, explanation(0, { steps: [text] })), rejectedFormat);
  }
});

test("fresh Read Result prose follows the same paragraph format as row explanations", () => {
  for (const readAnswer of [
    "What it does: Shows a root. Why it is used: Finds the answer.",
    "Click the positive crossing on line 1.\n\nRead its x-coordinate to answer the question.",
    "Click the graph. Click its crossing. Open the label. Read x. Use it as the answer.",
  ]) {
    assert.throws(() => validateExplanationQuality(calculator, explanation(1, { readAnswer }), true), rejectedFormat);
  }
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {
    readAnswer: "Click the positive x-intercept of the graph on line 1. Its point label gives x = 3, the positive solution requested in the question.",
  }), true));
});

test("the teaching target is not a brittle production proof or a reason to reject concise legacy prose", () => {
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {
    purposes: ["Graph the given equation to see its positive solution as the right-hand x-intercept."],
    readAnswer: "Click the positive x-intercept of line 1 and read x = 3.",
  }), true));
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {
    readAnswer: "Click the graph. Click its crossing. Open the label. Read x. Use it as the answer.",
  })), "stored explanations remain readable under the legacy validation path");
});

test("a small algebra change can name both-side operations and cancellation in one step", () => {
  assert.doesNotThrow(() => validateExplanationQuality(algebra, explanation(0, {
    steps: ["Add mx to both sides to leave y by itself. The -mx and +mx cancel on the left, giving y=mx+b."],
  })));
  assert.throws(() => validateExplanationQuality(algebra, explanation(0, {
    steps: ["Subtract 3 from both sides. The 3 terms cancel. Divide both sides by 2. The 2 factors cancel. Now x is alone."],
  })), rejectedFormat);
});

test("Math required cannot equate no manual calculation with no understanding", () => {
  assert.throws(() => validateExplanationQuality(calculator, explanation(1, {handMath:"No math required"})), rejectedFormat);
  assert.doesNotThrow(() => validateExplanationQuality(calculator, explanation(1, {handMath:"Concepts: an x-intercept makes the expression zero. Manual algebra: None. Manual calculations: None. Desmos: graphing and root finding."})));
  assert.throws(() => validateExplanationQuality({...calculator,cost:{...calculator.cost,derivationSteps:1}}, explanation(1, {handMath:"Manual algebra: None. Desmos does everything."})), rejectedFormat);
});

test("fresh generated calculator explanations require all disclosure categories; legacy entries remain readable", () => {
  const old = explanation(1, {handMath:null});
  assert.doesNotThrow(()=>validateExplanationQuality(calculator,old));
  assert.throws(()=>validateExplanationQuality(calculator,old,true),rejectedFormat);
  assert.doesNotThrow(()=>validateExplanationQuality(calculator,explanation(1,{handMath:"Concepts: roots make the expression zero. Manual algebra: None. Manual calculations: None. Desmos: finds graph roots."}),true));
});

test("a factored-root expression explains both its factors and scale", () => {
  const method = {...calculator,rows:[{latex:"f(x)=32(x-p)(x-q)",slider:null}]};
  assert.throws(()=>validateExplanationQuality(method,explanation(1,{purposes:["Enter this expression so Desmos can find the answer."]})),rejectedFormat);
  assert.doesNotThrow(()=>validateExplanationQuality(method,explanation(1,{purposes:["Each factor becomes zero at one of the roots, p or q. The original leading coefficient 32 keeps the same scale, so Desmos can compare this polynomial with the given one."]})));
});
