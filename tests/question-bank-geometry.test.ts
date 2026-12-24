import test from "node:test";
import assert from "node:assert/strict";
import { renderToString } from "katex";
import { BANK_GEOMETRY } from "../src/content/question-bank-geometry";
import { bankSolverSolution } from "../src/lib/question-bank-solution";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import { solutionSchema } from "../src/lib/solver-schema";
import { splitMathText } from "../src/lib/math-text";

// Evaluate the authored calculator steps independently of the stored answers.
const w = [2, 3, 4, 6];
const target = w.find((width) => (16 + 2 * width) * (10 + 2 * width) - 16 * 10 === 192);
const expected = [
  (2 * 84) / 12,
  32 * 15 * (20 - 4),
  ((5 * 12) / 2) * 18,
  24 * 15 + 2 * (24 + 15) * 9,
  12 ** 3 / ((6 ** 2 * 8) / 3),
  75 * Math.cbrt(64) ** 2,
  (4 * 6 ** 3) / 8 ** 2,
  target,
  180 - 118,
  (180 - 46) / 2,
  Math.min(3 * 22 + 12, 5 * 22 - 8),
  (14 * 1.8) / 2.4,
  20 - (20 * 6) / (6 + 4),
  180 - (7 * 15 - 5),
  12 * Math.sqrt(175 / 63),
  Array.from({ length: 20 }, (_, i) => i).filter((n) => n + 7 > 12 && n < 12 + 7).length,
  Math.sqrt(26 ** 2 - 10 ** 2),
  15 / 17,
  2.5 / (1 / 12),
  Math.sqrt(14 ** 2 - 7 ** 2) / Math.sqrt(3),
  2 * (5 / 13),
  Math.sqrt(17 ** 2 - 9 ** 2 - 12 ** 2),
  45 / (5 / 2 - 1),
  Math.sqrt(49),
  (-11 + 7) / 2,
  (360 * 11) / 36,
  124 / 2,
  -1 / ((3 + 1) / (8 - 2)),
  2 * Math.sqrt(23 + 49 + 9),
  (24 / 2) ** 2,
];
test("geometry readouts match the answer keys across all 30 problems", () => {
  assert.equal(BANK_GEOMETRY.length, 30);
  for (const [i, q] of BANK_GEOMETRY.entries()) {
    assert.equal(q.id, "qb-" + (153 + i));
    const solution = bankSolverSolution(q);
    assert.ok(solutionSchema.safeParse(solution).success, q.id);
    const answer = expected[i];
    assert.ok(typeof answer === "number");
    assert.ok(
      solution.result &&
        typeof solution.result.value === "number" &&
        Math.abs(solution.result.value - answer) < 1e-8,
      q.id,
    );
    assert.ok(gradeBankAnswer(q, q.answer), q.id);
    if (q.choices) {
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.deepEqual(
        q.choices.filter((value) => gradeBankAnswer(q, value)),
        [q.answer],
      );
    } else assert.ok(gradeBankAnswer(q, String(answer)), q.id);
  }
});
test("geometry notation renders in the question, hint and both solutions", () => {
  for (const q of BANK_GEOMETRY) {
    for (const row of q.solution.rows) renderToString(row.latex, { throwOnError: true });
    for (const text of [
      q.prompt,
      q.hint,
      q.solution.mathSolution,
      q.solution.idea,
      q.solution.readResult,
      q.solution.mathRequired,
      ...(q.choices ?? []),
    ]) {
      for (const part of splitMathText(text)) {
        if (part.type === "math") renderToString(part.value, { throwOnError: true });
        else assert.ok(!part.value.includes("$"), q.id);
      }
    }
  }
});
