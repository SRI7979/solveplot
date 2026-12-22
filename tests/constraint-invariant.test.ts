import assert from "node:assert/strict";
import { test } from "node:test";

import { isVerifiedInvariantRows, verifiedConstraintInvariant } from "../src/lib/constraint-invariant";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate, paperCandidate } from "./method-fixtures";

const question = "If 2x+y=20, what is the value of 8x^2+18x+8xy+9y+2y^2?";

test("hard disguised-variable case: exact invariant proof produces two executable Desmos rows", () => {
  const result = verifiedConstraintInvariant(question);
  assert.ok(result);
  assert.equal(result.answer, "980");
  assert.equal(result.constraintRow, "2x_{1}+y_{1}\\sim20");
  assert.equal(result.valueRow, "8x_{1}^{2}+8x_{1}y_{1}+2y_{1}^{2}+18x_{1}+9y_{1}");
  assert.match(result.identity ?? "", /2\(2x\+y\)\^2\+9\(2x\+y\)/);
  assert.equal(isVerifiedInvariantRows(question, [{ latex: result.constraintRow }, { latex: result.valueRow }]), true);
});

test("a changed coefficient or an extra premise never authorizes an arbitrary fitted pair", () => {
  assert.equal(verifiedConstraintInvariant("If 2x+y=20, what is the value of 8x^2+19x+8xy+9y+2y^2?"), null);
  assert.equal(verifiedConstraintInvariant("If 2x+y=20 and x>0, what is the value of 8x^2+18x+8xy+9y+2y^2?"), null);
  assert.equal(verifiedConstraintInvariant("If 2x+y=20, what is the value of 8x^2+18x+8xy+9y+2y^2 and x?"), null);
});

test("the proof generalizes to another affine constraint and quadratic expression", () => {
  const result = verifiedConstraintInvariant("Given 3x+2y=12, what is the value of 9x^2+12xy+4y^2+6x+4y?");
  assert.equal(result?.answer, "168");
  assert.equal(result?.constraintRow, "3x_{1}+2y_{1}\\sim12");
  assert.equal(verifiedConstraintInvariant("If x-y=2, what is the value of x^2-2xy+y^2?")?.identity, "x^{2}-2xy+y^{2}=(x-y)^2");
  assert.equal(verifiedConstraintInvariant("If x+y=2, what is the value of 7?"), null);
});

test("selection recommends the verified pair over a hand substitution and retains its proof for the explanation", () => {
  const input = candidatesResponseSchema.parse(candidatesResponse([
    paperCandidate({
      techniqueId: "direct-arithmetic",
      answer: "980",
      result: { type: "written", row: null, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "substitute and expand" },
      cost: { derivationSteps: 0, newPrimitives: 0, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 },
    }),
  ], { question }));
  const selection = selectMethods(input);
  assert.equal(selection.winnerId, "parameter-regression");
  assert.equal(selection.methods[0].answer, "980");
  assert.equal(selection.methods[0].rows.length, 2);
  assert.match(selection.structure ?? "", /2\(2x\+y\)\^2\+9\(2x\+y\)/);
  assert.ok(selection.methods.some((method) => method.techniqueId === "direct-arithmetic" && !method.rejected));
});

test("a wrong model answer cannot survive as an alternative on a proved-invariant problem", () => {
  const input = candidatesResponseSchema.parse(candidatesResponse([
    paperCandidate({ techniqueId: "direct-arithmetic", answer: "981" }),
  ], { question }));
  const selection = selectMethods(input);
  assert.equal(selection.winnerId, "parameter-regression");
  assert.equal(selection.methods.find((method) => method.techniqueId === "direct-arithmetic")?.rejected?.rule, "answer-consistency");
});

test("an arbitrary pair is rejected when the requested expression is not invariant", () => {
  const altered = "If 2x+y=20, what is the value of 8x^2+19x+8xy+9y+2y^2?";
  const input = candidatesResponseSchema.parse(candidatesResponse([
    graphCandidate({
      techniqueId: "parameter-regression",
      rung: 4,
      rows: [
        { latex: "2x_{1}+y_{1}\\sim20", slider: null, copiesRow: null },
        { latex: "8x_{1}^{2}+19x_{1}+8x_{1}y_{1}+9y_{1}+2y_{1}^{2}", slider: null, copiesRow: null },
      ],
      answer: "980",
      result: { type: "numeric", row: 2, relatedRows: [], value: 980, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "one fitted pair" },
      graphBounds: null,
    }),
  ], { question: altered }));
  assert.throws(() => selectMethods(input), /unproven-invariance/);
});
