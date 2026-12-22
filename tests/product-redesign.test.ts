import assert from "node:assert/strict";
import { test } from "node:test";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate, explanation, zeroCost } from "./method-fixtures";
import { validateExplanationQuality } from "../src/lib/method-presentation";
import { graphPreparation } from "../src/lib/graph-preparation";
import { splitMathText } from "../src/lib/math-text";
import { problemPreview } from "../src/lib/problem-preview";
import { INTERSECTION_EXAMPLE } from "../src/lib/product-example";
import { solutionSchema } from "../src/lib/solver-schema";

test("original equations beat a one-row transformed system even when all constants appear in choices", () => {
  const question = "y = x² - 4x + 1\ny = 2x + 8\nWhat is the positive x-coordinate of an intersection? Choices: 6, 7";
  const direct = graphCandidate({ techniqueId: "graph-both-sides", rows: [{ latex: "y=x^2-4x+1", slider: null }, { latex: "y=2x+8", slider: null }], answer: "7", result: { ...graphCandidate().result, type: "intersection", value: 7, relatedRows: [2] } });
  const transformed = graphCandidate({ rows: [{ latex: "y=x^2-6x-7", slider: null }], answer: "7", result: { ...graphCandidate().result, value: 7 }, cost: zeroCost });
  const selection = selectMethods(candidatesResponseSchema.parse(candidatesResponse([transformed, direct], { question })));
  assert.equal(selection.winnerId, "graph-both-sides");
  const alternate = selection.methods.find(method => method.techniqueId === "intercept-read")!;
  assert.equal(alternate.rejected, null);
  assert.ok(alternate.cost.setupConstructions >= 3);
  assert.equal(alternate.cost.derivationSteps, 0, "a prepared expression is not work the student is asked to do");
});

test("preparation detection generalizes, but does not penalize an original intercept question", () => {
  for (const [question, expression] of [
    ["y=x²+2x-3\ny=4x+5\nFind their intersection", "y=x^2-2x-8"],
    ["y=3x²+1\ny=x+6\nFind their intersection", "y=3x^2-x-5"],
  ]) assert.ok(graphPreparation(question, [{ latex: expression }], "x_intercept"));
  assert.equal(graphPreparation("Find the roots of y=x²-6x-7", [{ latex: "y=x^2-6x-7" }], "x_intercept"), null);
  assert.equal(graphPreparation("y=x²+1 and y=3x. Find a zero of the first function.", [{ latex: "y=x^2+1" }], "x_intercept"), null);
});

test("zero-hand-work metadata cannot silently acquire hand algebra in the explanation", () => {
  const method = selectMethods(candidatesResponseSchema.parse(candidatesResponse())).methods[0];
  assert.throws(() => validateExplanationQuality(method, explanation(1, { handMath: "Subtract the equations and collect the terms." })), /zero hand steps/);
  assert.doesNotThrow(() => validateExplanationQuality(method, explanation(1, { handMath: null })));
  assert.throws(() => validateExplanationQuality(method, explanation(1, { handMath: null, purposes: ["Rearrange the original equations and collect like terms."] })), /cannot ask the student/);
});

test("prose contractions and line-separated equations survive rendering", () => {
  for (const text of ["It isn't a new equation.", "That's the student's answer.", "I'm not sure."]) {
    assert.deepEqual(splitMathText(text), [{ type: "text", value: text }]);
  }
  const parts = splitMathText("y=x^2+1\ny=2x+8\nA. 6\nB. 7");
  assert.equal(parts.filter(part => part.type === "text" && part.value.includes("\n")).length, 3);
  assert.ok(splitMathText("Click the x_intercept.").some(part => part.type === "text" && part.value.includes("-intercept")));
  assert.ok(!splitMathText("x's value is 7").some(part => part.value.includes("prime")));
});

test("history excerpt preserves equations separately from the prompt", () => {
  assert.deepEqual(problemPreview("y=x²-4x+1\ny=2x+8\nWhat is the positive intersection?"), { title: "What is the positive intersection?", excerpt: "y=x²-4x+1\ny=2x+8" });
});

test("the recorded example is valid and its intersections satisfy both original equations", () => {
  solutionSchema.parse(INTERSECTION_EXAMPLE);
  for (const x of [-1, 7]) assert.equal(x*x-4*x+1, 2*x+8);
  assert.equal(INTERSECTION_EXAMPLE.answer, "7");
});
