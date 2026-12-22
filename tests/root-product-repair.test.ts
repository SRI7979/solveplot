import assert from "node:assert/strict";
import test from "node:test";
import OpenAI from "openai";
import { desmosNativePlan, repairCachedDesmosNativePlans, repairDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { parseNumber } from "../src/lib/answer-consistency";
import { proveRootRelationship } from "../src/lib/root-relationship-proof";
import { toNumber } from "../src/lib/linear-forms";
import { presentMethod, validateExplanationQuality } from "../src/lib/method-presentation";
import { createMemorySolveCache, type CacheEntry } from "../src/lib/solve-cache";
import { explainMethod } from "../src/lib/solve-pipeline";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, explanation, graphCandidate } from "./method-fixtures";
import { rootProductScreenshotQuestion as question, rootProductVariants, screenshotIdentityCandidate, rootProductPaperCandidate } from "./root-product-fixtures";

const response = () => candidatesResponseSchema.parse(candidatesResponse([screenshotIdentityCandidate(), rootProductPaperCandidate()], { question }));

test("exact screenshot wording gets the original graph and original relation fit even when neither was proposed", () => {
  const original = response();
  assert.equal(original.candidates.some(candidate => candidate.rows.some(row => /^f\(x\)=/.test(row.latex))), false);
  const repaired = repairDesmosNativePlans(original);
  const selected = selectMethods(repaired);
  const winner = selected.methods.find(method => method.id === selected.winnerId)!;
  assert.equal(winner.techniqueId, "parameter-regression");
  assert.equal(parseNumber(winner.answer), 0.125);
  const proof = proveRootRelationship(question, winner.rows);
  assert.ok(proof, "the displayed graph, root coordinates and original target relation must form a complete proved workflow");
  assert.equal(toNumber(proof.exact), 0.125);
  assert.equal(winner.rows.length, 7);
  assert.equal(winner.cost.derivationSteps, 0);
  assert.ok(winner.graphBounds && winner.graphBounds.left < -37.99 && winner.graphBounds.right > -2.64, "both graph roots should be visible without a blind zoom search");
  assert.match(winner.rows[5].latex, /(?:~|\\sim)/);
  assert.equal(winner.rows[6].latex, "k");
  assert.ok(!winner.rows.some(row => /\(x_?1?-u\)|uv\//.test(row.latex)), "the recommended student workflow should not reconstruct factors or isolate k by division");
  const alternative = selected.methods.find(method => method.techniqueId === "identity-regression");
  assert.ok(alternative && !alternative.rejected, "a valid factor fit remains a usable alternative");
  assert.ok(alternative.cost.derivationSteps > winner.cost.derivationSteps, "model-reported zero burden must not hide the factor construction and rearranged quotient");
});

test("candidate order and a model preference for identity regression cannot displace the lower-burden original workflow", () => {
  const inputs = [
    [screenshotIdentityCandidate(), rootProductPaperCandidate()],
    [rootProductPaperCandidate(), screenshotIdentityCandidate()],
    [screenshotIdentityCandidate()],
    [rootProductPaperCandidate()],
  ];
  const winningRows = new Set<string>();
  for (const candidates of inputs) {
    const original = candidatesResponseSchema.parse(candidatesResponse(candidates, { question, preferredTechniqueId: "identity-regression" }));
    const selected = selectMethods(repairDesmosNativePlans(original));
    const winner = selected.methods.find(method => method.id === selected.winnerId)!;
    assert.ok(proveRootRelationship(question, winner.rows));
    winningRows.add(JSON.stringify(winner.rows.map(row => row.latex)));
  }
  assert.equal(winningRows.size, 1, "the supported family should recover one stable workflow when discovery changes");
});

test("root-product recognition handles screenshot math delimiters and changed coefficients or parameter labels", () => {
  const delimited = question.replace("32x²+(8a+5b)x+(20a+12b)=0", "$32x^{2}+(8a+5b)x+(20a+12b)=0$").replace("k(5a+3b)", "$k(5a+3b)$");
  for (const variant of [{ id: "screenshot-math-delimiters", question: delimited, value: 0.125 }, ...rootProductVariants]) {
    const plan = desmosNativePlan(variant.question);
    assert.ok(plan, variant.id);
    const proof = proveRootRelationship(variant.question, plan.candidate.rows);
    assert.ok(proof, variant.id);
    assert.equal(toNumber(proof.exact), variant.value, variant.id);
    assert.equal(parseNumber(plan.candidate.answer), variant.value, variant.id);
    const selected = selectMethods(candidatesResponseSchema.parse(candidatesResponse([plan.candidate], { question: variant.question })));
    assert.equal(selected.methods[0].rejected, null, variant.id);
    assert.doesNotThrow(() => validateExplanationQuality(selected.methods[0], plan.explanation), variant.id);
  }
});

test("parameter names cannot collide with the function name or the two copied root names", () => {
  const relabeled = question.replaceAll("8a+5b", "8p+5q").replaceAll("20a+12b", "20p+12q")
    .replaceAll("5a+3b", "5p+3q").replace("a and b", "p and q").replace(/\bk\b/g, "f");
  const plan = desmosNativePlan(relabeled);
  assert.ok(plan);
  assert.ok(proveRootRelationship(relabeled, plan.candidate.rows));
  assert.equal(plan.candidate.rows[6].latex, "f");
  const assignedNames = plan.candidate.rows.slice(0, 5).map(row => row.latex.split(/[=(]/)[0]);
  assert.equal(new Set(assignedNames).size, 5);
  assert.ok(!assignedNames.includes("f"), "the requested fit parameter must remain free");
});

test("numeric choices map the fitted value uniquely and ambiguous choices leave ordinary solving intact", () => {
  const choices = [{ label: "A", text: "1/4" }, { label: "B", text: "1/8" }, { label: "C", text: "8" }, { label: "D", text: "4" }];
  const original = candidatesResponseSchema.parse(candidatesResponse([screenshotIdentityCandidate()], { question, choices }));
  const selected = selectMethods(repairDesmosNativePlans(original));
  const winner = selected.methods.find(method => method.id === selected.winnerId)!;
  assert.equal(winner.result.choiceLabel, "B");
  assert.ok(proveRootRelationship(question, winner.rows));
  const ambiguous = candidatesResponseSchema.parse(candidatesResponse([screenshotIdentityCandidate()], { question, choices: [...choices, { label: "E", text: "0.125" }] }));
  assert.deepEqual(repairDesmosNativePlans(ambiguous), ambiguous, "a duplicate numeric answer is not an unambiguous A/B/C/D mapping");
});

test("a matching numerical sample never excuses a nonconstant relationship or an unparsed restriction", () => {
  const unsupported = [
    question.replace("20a+12b", "19a+13b"), // Same sample value at a=b, different ratio away from it.
    question.replace("positive constants", "positive integers"),
    question.replace("positive constants", "positive constants with a+b=200"),
    question.replace("product of the solutions", "sum of the solutions"),
    question.replace("where k is a constant", "where k depends on a"),
    question + " Also a<20.",
    question + " The solutions must both be positive.",
    question.replace("(8a+5b)x", "0x"), // This positive quadratic has no real roots to click.
  ];
  for (const q of unsupported) assert.equal(desmosNativePlan(q), null, q);
  const ordinary = candidatesResponseSchema.parse(candidatesResponse([graphCandidate()]));
  assert.deepEqual(repairDesmosNativePlans(ordinary), ordinary, "unrelated graph problems should retain the existing pipeline");
});

test("a tiny nonzero root cannot round to zero or pass with a large relative readout error", () => {
  // The exact k is 1.25e-14. An absolute 1e-7 tolerance would incorrectly
  // accept both a zero readout and a nonzero readout four times too large.
  const tiny = question.replace("20a+12b", "0.000000000002a+0.0000000000012b");
  const rows = ["a=100", "b=100", "f(x)=32x^2+(8a+5b)x+(0.000000000002a+0.0000000000012b)",
    "p=-40.62499999999975", "q=-0.0000000000002461538461538477", "p*q~k(5a+3b)", "k"].map(latex => ({ latex }));
  const precise = proveRootRelationship(tiny, rows);
  assert.ok(precise, "a sufficiently precise nonzero copied root still supports the exact relationship");
  assert.equal(toNumber(precise.exact), 1.25e-14);
  for (const inaccurate of ["q=0", "q=-0.000000000001"]) {
    assert.equal(proveRootRelationship(tiny, rows.map((row, i) => i === 4 ? { latex: inaccurate } : row)), null, inaccurate);
  }
  assert.equal(desmosNativePlan(tiny), null, "the fixed nine-decimal recipe must decline when it cannot preserve a root");
});

test("old cache entries, retry entries and saved solutions recover the preferred workflow without an API request", async () => {
  const original = selectMethods(response());
  const oldMethod = original.methods.find(method => method.techniqueId === "identity-regression" && !method.rejected)!;
  assert.ok(oldMethod, "fixture represents the original runnable identity candidate");
  const entry: CacheEntry = { version: 1, cacheKey: "root-product-screenshot", promptConfigVersion: "old", question, choices: null, structure: null, methods: original.methods, winnerId: oldMethod.id, modelPreference: "identity-regression", retryOf: null, createdAt: "" };
  const staleExplanation = explanation(5, { why: "Fit the quadratic to the product of its root factors.", handMath: "Recognize the factored form and divide the product of its roots by 5a+3b.", readAnswer: "The ratio is 0.125." });
  const oldSaved = presentMethod(entry, oldMethod, staleExplanation);
  const cache = createMemorySolveCache();
  for (const retryOf of [null, "previous-desmos-retry"]) {
    const fixed = repairCachedDesmosNativePlans({ ...entry, retryOf });
    const winner = fixed.methods.find(method => method.id === fixed.winnerId)!;
    assert.ok(proveRootRelationship(question, winner.rows));
    assert.notEqual(winner.id, oldMethod.id, "old engine verdicts must not apply to new rows");
    assert.match(winner.id, /-native-/);
    assert.equal(fixed.retryOf, retryOf);
    await cache.putEntry(fixed);
    const explained = await explainMethod({ client: new OpenAI({ apiKey: "test", maxRetries: 0 }), cache,
      context: { model: "test-model", candidateInstructions: "", version: "test" }, tier: { priorityUnavailable: false }, diagnosticId: "root-product-repair" }, fixed, winner);
    assert.equal(explained.source, "cache", "native explanation should not require a paid rewrite");
    assert.equal(parseNumber(explained.solution.answer), 0.125);
    assert.ok(proveRootRelationship(question, explained.solution.expressions));
  }
  const saved = repairSavedNativeSolution(oldSaved);
  assert.ok(proveRootRelationship(question, saved.expressions));
  assert.equal(parseNumber(saved.answer), 0.125);
  assert.deepEqual(repairSavedNativeSolution(saved), saved, "reopening an already repaired saved plan should be stable");
});

test("authored graph-root instructions explain copying and precision without inventing a live calculator observation", () => {
  const plan = desmosNativePlan(question);
  assert.ok(plan);
  const text = JSON.stringify(plan.explanation);
  assert.match(text, /click|select/i, "the student needs instructions to locate the roots");
  assert.match(text, /approx|round|decimal|precision/i, "the authored roots are approximate coordinates");
  assert.doesNotMatch(text, /(?:we|I) (?:clicked|tested|verified)|live Desmos|Desmos was checked/i);
  assert.match(text, /constant/i, "the reason positive samples are allowed must be stated");
});
