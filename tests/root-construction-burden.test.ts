import assert from "node:assert/strict";
import test from "node:test";
import { constructedRootFactors, rootProductQuotientRows } from "../src/lib/root-construction-burden";
import { ExplanationError, validateExplanationQuality } from "../src/lib/method-presentation";
import { CANDIDATE_INSTRUCTIONS } from "../src/lib/solver-instructions";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, explanation } from "./method-fixtures";
import { rootProductScreenshotQuestion as question, screenshotIdentityCandidate } from "./root-product-fixtures";

const rows = (values: string[]) => values.map(latex => ({ latex }));

test("root-factor construction includes indexed inputs and solution wording", () => {
  for (const input of ["x", "x_1", "x_{1}", "t_2"]) {
    const row = `32${input}^2+(8a+5b)${input}+(20a+12b)~32(${input}-u)(${input}-v)`;
    assert.deepEqual(constructedRootFactors(question, rows([row])), [0], input);
  }
  assert.deepEqual(constructedRootFactors(question, screenshotIdentityCandidate().rows), [3]);
  assert.deepEqual(constructedRootFactors(question, rows(["32(x-u)(t-v)"])), [], "different inputs are not a root-factor pair");
});

test("copying the supplied factored form into indexed inputs adds no construction", () => {
  assert.deepEqual(constructedRootFactors("The solutions of 32(x-u)(x-v)=0", rows(["32(x_{1}-u)(x_{1}-v)"])), []);
  assert.deepEqual(constructedRootFactors("The roots of 4(t-p)(t-q)=0", rows(["4(t_2-p)(t_2-q)"])), []);
  assert.deepEqual(constructedRootFactors(question, rows(["f(x)=32x^2+(8a+5b)x+(20a+12b)"])), []);
});

test("a rearranged quotient of fitted roots is a separate construction", () => {
  const prefix = rows(["x_1=[1...5]", "32x_1^2+(8a+5b)x_1+(20a+12b)~32(x_1-u)(x_1-v)"]);
  for (const readout of ["uv/(5a+3b)", "k=uv/(5a+3b)", String.raw`\frac{u v}{5a+3b}`]) {
    assert.deepEqual(rootProductQuotientRows(question, [...prefix, { latex: readout }]), [2], readout);
  }
  assert.deepEqual(rootProductQuotientRows(question, [...prefix, { latex: "uv~k(5a+3b)" }, { latex: "k" }]), [], "fitting the given relation does not divide it by hand");
  assert.deepEqual(rootProductQuotientRows(question + " Evaluate uv/(5a+3b).", [...prefix, { latex: "uv/(5a+3b)" }]), [], "copying an explicitly supplied quotient is not rearrangement");
  assert.deepEqual(rootProductQuotientRows(question, [...prefix, { latex: "ab/(5a+3b)" }]), [], "unrelated products are not inferred to be roots");
});

test("copied graph roots also disclose a quotient, while unrelated arithmetic is exempt", () => {
  const graph = rows(["f(x)=32x^2+(8a+5b)x+(20a+12b)", "p=-37.99293145", "q=-2.63206855", "pq/(5a+3b)"]);
  assert.deepEqual(rootProductQuotientRows(question, graph), [3]);
  assert.deepEqual(rootProductQuotientRows("Calculate the area divided by the width", graph), []);
  assert.deepEqual(rootProductQuotientRows(question, rows(["p=2", "q=3", "pq/(5a+3b)"])), [], "two assigned letters alone do not establish graph roots");
});

test("selection charges factor construction and quotient rearrangement independently", () => {
  const selection = selectMethods(candidatesResponseSchema.parse(candidatesResponse([screenshotIdentityCandidate()], { question })));
  const method = selection.methods.find(candidate => candidate.techniqueId === "identity-regression")!;
  assert.equal(method.rejected, null);
  assert.ok(method.cost.derivationSteps >= 2);
  assert.ok(method.cost.oneOffFacts >= 1);
  assert.ok(method.repairs.some(message => /factored polynomial/.test(message)));
  assert.ok(method.repairs.some(message => /root-product relationship into a quotient/.test(message)));
});

test("indexed factor and quotient line explanations cannot hide their mathematical setup", () => {
  const method = selectMethods(candidatesResponseSchema.parse(candidatesResponse([screenshotIdentityCandidate()], { question }))).methods[0];
  const purposes = [
    "Set a to a permitted positive value so the constant relationship can be checked on a concrete example.",
    "Set b to a permitted positive value for the same example.",
    "Use several input values so Desmos can compare the two polynomial forms.",
    "Each factor becomes zero at one root. The original leading coefficient 32 keeps the same scale, so Desmos can fit the roots of the given polynomial.",
    "Divide the root product by 5a+3b to isolate k in the given relationship. Desmos calculates that ratio.",
  ];
  const good = explanation(5, {
    why: "The two matching polynomial forms have the same roots, whose product determines the requested constant.",
    handMath: "Concepts: each root gives a zero factor with the original leading coefficient. Manual algebra: construct the factor form and divide the product relation to isolate k. Manual calculations: None. Desmos: fits the roots and evaluates the quotient.",
    purposes,
    readAnswer: "The final ratio gives k=0.125.",
  });
  assert.doesNotThrow(() => validateExplanationQuality(method, good, true));
  for (const index of [3, 4]) {
    const incomplete = [...purposes];
    incomplete[index] = "Desmos gives the required number from this calculation.";
    assert.throws(() => validateExplanationQuality(method, { ...good, purposes: incomplete }, true),
      error => error instanceof ExplanationError && error.stage === "explanation_quality");
  }
});

test("candidate instructions permit checked root coordinates without forcing a factored form", () => {
  assert.match(CANDIDATE_INSTRUCTIONS, /reuse\s+accurately checked root coordinates in the relationship printed in the question/i);
  assert.match(CANDIDATE_INSTRUCTIONS, /independently verify any exact fraction or integer against the original\s+conditions/i);
  assert.match(CANDIDATE_INSTRUCTIONS, /Do not force a factored-form identity or rearranged quotient/i);
  assert.doesNotMatch(CANDIDATE_INSTRUCTIONS, /Never multiply[^\n]{0,100}clicked decimals/i);
});
