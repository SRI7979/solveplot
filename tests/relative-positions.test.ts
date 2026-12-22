import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { desmosNativePlan, repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { detectStructures } from "../src/lib/library-trace";
import { hasOffsetPointsCue, relativeLineFacts, relativeLineConstruction } from "../src/lib/relative-positions";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";
import { validateExplanationQuality } from "../src/lib/method-presentation";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate, paperCandidate, zeroCost } from "./method-fixtures";

const QUESTION = "The table gives the coordinates of two points on a line in the xy-plane: (k, 13) and (k + 7, −15). The y-intercept of the line is (k − 5, b), where k and b are constants. What is the value of b?";
const index = buildRetrievalIndex(readFileSync(new URL("../src/content/desmos-tricks.md", import.meta.url), "utf8"));

const PACKED = ["[mk+b,m(k+7)+b,k-5]\\sim[13,-15,0]", "b"];
const bracketCandidate = (rows = PACKED) => graphCandidate({
  techniqueId: "bracket-regression", rung: 4, answer: "33",
  rows: rows.map(latex => ({ latex, slider: null, copiesRow: null })),
  result: { type: "numeric", row: rows.length, relatedRows: [], value: 33, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "y-intercept b" },
  graphBounds: null, cost: { ...zeroCost },
});

test("exact facts for two points and a third, all given relative to one unknown offset", () => {
  const facts = relativeLineFacts(QUESTION)!;
  assert.equal(facts.offset, "k");
  assert.equal(facts.target, "b");
  assert.deepEqual(facts.anchored, { xs: ["0", "7"], ys: ["13", "-15"], targetX: "-5" });
  assert.equal(facts.answer, "33");
  // Changed numbers keep the structure; the second point may lie to the left, and the answer may be a decimal.
  const changed = relativeLineFacts("The table gives the coordinates of two points on a line in the xy-plane: (m, 2) and (m + 4, 10). The line also passes through (m + 10, t), where m and t are constants. What is the value of t?")!;
  assert.deepEqual(changed.anchored, { xs: ["0", "4"], ys: ["2", "10"], targetX: "10" });
  assert.equal(changed.answer, "22");
  const left = relativeLineFacts("A line passes through (a + 3, 5) and (a - 1, 13). The line also passes through (a, c), where a and c are constants. What is the value of c?")!;
  assert.deepEqual(left.anchored, { xs: ["0", "-4"], ys: ["5", "13"], targetX: "-3" });
  assert.equal(left.answer, "11");
  assert.equal(relativeLineFacts("A line passes through (k, 1) and (k + 4, 2). The line also passes through (k + 2, b), where k and b are constants. What is the value of b?")!.answer, "1.5");
});

test("a printed table of positions is read the same way as inline coordinates", () => {
  const table = "The table gives the coordinates of two points on a line in the xy-plane.\nx | y\nk | 13\nk + 7 | \u221215\nThe y-intercept of the line is (k \u2212 5, b), where k and b are constants. What is the value of b?";
  assert.equal(relativeLineFacts(table)?.answer, "33");
  assert.deepEqual(desmosNativePlan(table)?.candidate.rows.map(row => row.latex), ["x_{1}=[0,7]", "y_{1}=[13,-15]", "y_{1}\\sim mx_{1}+h", "x=-5"]);
  assert.equal(hasOffsetPointsCue(table), true);
});

test("declines where re-anchoring is not justified", () => {
  const declined = [
    // The offset itself is requested, or appears outside the three positions.
    QUESTION.replace("value of b", "value of k"),
    QUESTION.replace("where k and b are constants", "where k is a positive integer and b is a constant"),
    QUESTION.replace("What is the value of b?", "If k > 3, what is the value of b?"),
    // The shape is not a line, or the fit is approximate.
    QUESTION.replaceAll("line", "parabola"),
    QUESTION.replace("on a line", "on the exponential graph"),
    "The line of best fit passes near (k, 13) and (k + 7, −15) and (k − 5, b), where k and b are constants. What is the value of b?",
    // The unknown point is not offset from the same letter, so its height depends on the offset.
    QUESTION.replace("(k − 5, b)", "(0, b)"),
    // Two points at the same horizontal position do not determine a line.
    QUESTION.replace("(k + 7, −15)", "(k, −15)"),
    // The requested letter must be the unknown point's height.
    QUESTION.replace("value of b", "value of c"),
    // Only one known point.
    "A line passes through (k, 13) and (k − 5, b), where k and b are constants. What is the value of b?",
  ];
  for (const question of declined) {
    assert.equal(relativeLineFacts(question), null, question);
    assert.equal(desmosNativePlan(question), null, question);
  }
  // The retrieval cue is deliberately looser than the exact plan, and still hints for them.
  assert.equal(hasOffsetPointsCue(QUESTION), true);
  assert.equal(hasOffsetPointsCue(QUESTION.replace("value of b", "value of k")), true);
  assert.equal(hasOffsetPointsCue("The points (1, 2) and (3, 4) lie on a line. What is the slope?"), false);
  assert.equal(hasOffsetPointsCue("The graph of y = x^2 passes through (x, y). What is y?"), false);
});

test("the plan anchors the first point at 0, fits the line, and reads the third position on a vertical line", () => {
  const plan = desmosNativePlan(QUESTION)!;
  assert.deepEqual(plan.candidate.rows.map(row => row.latex), ["x_{1}=[0,7]", "y_{1}=[13,-15]", "y_{1}\\sim mx_{1}+h", "x=-5"]);
  assert.equal(plan.candidate.techniqueId, "linear-regression");
  assert.equal(plan.candidate.strategy, 80);
  assert.equal(plan.candidate.answer, "33");
  assert.equal(plan.candidate.result.type, "intersection");
  assert.equal(plan.candidate.result.row, 4);
  assert.deepEqual(plan.candidate.result.relatedRows, [3]);
  assert.deepEqual(plan.candidate.cost, { derivationSteps: 0, newPrimitives: 0, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 });
  // The fitted letters do not reuse the question's b (or its k).
  const used = plan.candidate.rows.map(row => row.latex).join(" ");
  assert.doesNotMatch(used, /\bb\b|\bk\b/);
  // A question that already uses m and h gets other fitted letters.
  const crowded = desmosNativePlan(QUESTION.replace(/\bk\b/g, "m").replace(/\bb\b/g, "h"))!;
  assert.doesNotMatch(crowded.candidate.rows[2].latex, /mx|\+h/);
  assert.match(crowded.candidate.rows[2].latex, /^y_\{1\}\\sim [a-z]x_\{1\}\+[a-z]$/);
});

test("the explanation unpacks every row without reusing the question's letters or hiding work", () => {
  const { explanation } = desmosNativePlan(QUESTION)!;
  assert.match(explanation.why, /don.t need to know k/i);
  assert.match(explanation.why, /7 units to the right/);
  assert.match(explanation.why, /5 units to the left/);
  assert.equal(explanation.purposes.length, 4);
  assert.match(explanation.purposes[0], /\(0, ?13\)|x ?= ?0/);
  assert.match(explanation.purposes[2], /~/);
  assert.match(explanation.purposes[2], /h/);
  assert.match(explanation.purposes[2], /not b|instead of b|because b/i);
  assert.match(explanation.purposes[3], /5 units to the left/);
  assert.match(explanation.readAnswer!, /33/);
  for (const label of ["Concepts", "Manual algebra", "Manual calculations", "Desmos"]) {
    assert.match(explanation.handMath!, new RegExp(`${label}:\\s*\\S`));
  }
  assert.match(explanation.handMath!, /Manual algebra:\s*None/);
  assert.match(explanation.handMath!, /Manual calculations:\s*None/);
});

test("a packed regression that builds the line over symbolic coordinates is charged for that construction", () => {
  assert.deepEqual(relativeLineConstruction(QUESTION, PACKED.map(latex => ({ latex }))), { derivationFloor: 1, factFloor: 1 });
  // Without the intercept clause only the constructed line equation is charged.
  const noIntercept = QUESTION.replace("The y-intercept of the line is (k − 5, b)", "The line also passes through (k − 5, b)");
  assert.deepEqual(relativeLineConstruction(noIntercept, [{ latex: "[mk+b,m(k+7)+b,m(k-5)+b]\\sim[13,-15,b]" }]), { derivationFloor: 1, factFloor: 0 });
  // Rows that copy only numbers from the question, or an unrelated question, are not charged.
  assert.equal(relativeLineConstruction(QUESTION, ["x_{1}=[0,7]", "y_{1}=[13,-15]", "y_{1}\\sim mx_{1}+h", "x=-5"].map(latex => ({ latex }))), null);
  assert.equal(relativeLineConstruction("What is the positive solution to x^2 = 9?", PACKED.map(latex => ({ latex }))), null);
});

test("selection charges the packed regression, so the model's own report cannot hide it", () => {
  const selection = selectMethods(candidatesResponseSchema.parse(candidatesResponse([bracketCandidate(), paperCandidate({ techniqueId: "direct-arithmetic", answer: "33", result: { type: "written", row: null, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "k=5; slope = −4; b=33" }, cost: { ...zeroCost, derivationSteps: 3, oneOffFacts: 1 } })], { question: QUESTION })));
  const packed = selection.methods.find(method => method.techniqueId === "bracket-regression")!;
  assert.equal(packed.cost.derivationSteps, 1);
  assert.equal(packed.cost.oneOffFacts, 1);
  assert.doesNotMatch(packed.shape, /no algebra/);
  assert.ok(packed.repairs.some(repair => /line equation|symbolic/i.test(repair)));
});

test("with the relative-position table available it wins, and the packed regression and the math way stay listed", () => {
  const response = repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([
    bracketCandidate(),
    paperCandidate({ techniqueId: "direct-arithmetic", answer: "33", result: { type: "written", row: null, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "k=5; slope = −4; b=33" }, cost: { ...zeroCost, derivationSteps: 3, oneOffFacts: 1 } }),
  ], { question: QUESTION })));
  const selection = selectMethods(response);
  const winner = selection.methods.find(method => method.id === selection.winnerId)!;
  assert.equal(winner.techniqueId, "linear-regression");
  assert.equal(winner.approach, "desmos");
  assert.deepEqual(winner.rows.map(row => row.latex), ["x_{1}=[0,7]", "y_{1}=[13,-15]", "y_{1}\\sim mx_{1}+h", "x=-5"]);
  const ids = selection.methods.filter(method => !method.rejected).map(method => method.techniqueId);
  assert.ok(ids.includes("bracket-regression"), "the valid packed regression remains an alternative");
  assert.ok(ids.includes("direct-arithmetic"), "the math way remains listed");
});

test("the model's own anchored-at-zero table is judged by the same hierarchy, with no fixed technique ranking", () => {
  // A table anchored at the solved value k=5 hides that derivation; the packed regression is charged too.
  const solvedK = graphCandidate({
    techniqueId: "linear-regression", rung: 4, answer: "33",
    rows: ["x_{1}=[5,5+7]", "y_{1}=[13,-15]", "y_{1}\\sim mx_{1}+b", "b"].map(latex => ({ latex, slider: null, copiesRow: null })),
    result: { type: "numeric", row: 4, relatedRows: [], value: 33, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "y-intercept b" },
    graphBounds: null, cost: { ...zeroCost, derivationSteps: 1 },
  });
  const selection = selectMethods(candidatesResponseSchema.parse(candidatesResponse([bracketCandidate(), solvedK], { question: QUESTION })));
  const kept = selection.methods.filter(method => !method.rejected).map(method => method.techniqueId);
  assert.deepEqual(kept.sort(), ["bracket-regression", "linear-regression"]);
});

test("retrieval treats shared unknown offsets as a search hypothesis and names the new strategy", () => {
  const result = retrieveStrategies(index, QUESTION);
  assert.ok(result.structures.includes("symbolic-offset-points"));
  assert.equal(result.fallback, false);
  assert.ok(result.strategyIds.includes(80));
  assert.match(result.focusHint, /Search hypothesis/);
  assert.match(result.focusHint, /first position at 0|distances/);
  assert.match(result.focusHint, /does not ask for the offset|not ask for the offset/);
  // Hints never carry the question's coefficients or answer.
  assert.doesNotMatch(result.focusHint, /\b33\b|-15|k\s*\+\s*7/);
  assert.ok(!retrieveStrategies(index, "The line of best fit for the table is y = mx + b. What is m?").structures.includes("symbolic-offset-points"));
  assert.deepEqual(detectStructures(QUESTION, null).find(item => item.detector === "symbolic-offset-points")?.techniques, ["linear-regression"]);
});

test("the library teaches the strategy with its counterexamples", () => {
  const entry = index.strategies.find(strategy => strategy.number === 80)!;
  assert.ok(entry, "strategy 80 exists");
  assert.deepEqual(entry.techniques, ["linear-regression"]);
  assert.match(entry.body, /x_\{1\}=\[0,/);
  assert.match(entry.body, /\\sim mx_\{1\}\+h/);
  assert.match(entry.body, /vertical line/);
  assert.match(entry.body, /BAD/);
  assert.match(entry.body, /Do NOT: re-anchor/);
});

test("the plan's own explanation passes the server's explanation and Math required checks", () => {
  for (const question of [QUESTION, "The table gives the coordinates of two points on a line in the xy-plane: (t, 8) and (t \u2212 6, \u221210). The line also passes through (t + 4, s), where t and s are constants. What is the value of s?"]) {
    const response = repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([paperCandidate({ techniqueId: "direct-arithmetic", answer: "33", result: { type: "written", row: null, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "by hand" }, cost: { ...zeroCost, derivationSteps: 3 } })], { question })));
    const selection = selectMethods(response);
    const winner = selection.methods.find(method => method.id === selection.winnerId)!;
    assert.equal(winner.techniqueId, "linear-regression");
    const { explanation } = desmosNativePlan(question)!;
    assert.doesNotThrow(() => validateExplanationQuality(winner, explanation, true));
    assert.equal(explanation.purposes.length, winner.rows.length);
  }
});
