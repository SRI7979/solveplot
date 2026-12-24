import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { BANK_BATCH_5, challengeMath, rushMath } from "../src/content/question-bank-batch-5";
import { BANK_QUESTIONS, BANK_SKILLS } from "../src/content/question-bank";
import { gradeBankAnswer, parseBankNumber } from "../src/lib/question-bank-answer";
import { bankSolverSolution } from "../src/lib/question-bank-solution";
import { solutionSchema } from "../src/lib/solver-schema";
import type { QuestionBankQuestion } from "../src/lib/question-bank-types";

test("Bank, Rush and Challenge each add 100 exclusive questions across every math skill", () => {
  const combined = [...BANK_QUESTIONS, ...rushMath, ...challengeMath];
  assert.equal(new Set(combined.map((q) => q.id)).size, combined.length);
  assert.equal(new Set(combined.map((q) => q.prompt)).size, combined.length);
  assert.deepEqual(
    BANK_QUESTIONS.filter((q) => q.provenance.batch === "batch-5"),
    BANK_BATCH_5,
  );
  for (const set of [BANK_BATCH_5, rushMath, challengeMath]) {
    assert.equal(set.length, 100);
    assert.deepEqual(new Set(set.map((q) => q.skillId)), new Set(BANK_SKILLS.map((s) => s.id)));
    assert.ok(set.some((q) => q.choices) && set.some((q) => !q.choices));
  }
  assert.ok(challengeMath.every((q) => q.difficulty === "Hard"));
});

test("Every addition renders and accepts exactly the intended answer", () => {
  for (const q of [...BANK_BATCH_5, ...rushMath, ...challengeMath]) {
    assert.equal(solutionSchema.safeParse(bankSolverSolution(q)).success, true, q.id);
    assert.ok(gradeBankAnswer(q, q.answer), q.id);
    assert.ok(!gradeBankAnswer(q, ""), q.id);
    if (q.choices) {
      assert.equal(q.choices.length, 4, q.id);
      assert.equal(new Set(q.choices.map(parseBankNumber)).size, 4, q.id);
      assert.deepEqual(
        q.choices.filter((c) => gradeBankAnswer(q, c)),
        [q.answer],
        q.id,
      );
    } else {
      if (q.answer.includes("/")) assert.match(q.prompt, /as a fraction/, q.id);
      const value = parseBankNumber(q.answer);
      assert.ok(value !== null, q.id);
      assert.ok(gradeBankAnswer(q, String(value)), q.id);
      assert.ok(!gradeBankAnswer(q, String(value + 1)), q.id);
    }
    const fields = [q.prompt, q.hint, q.solution.mathSolution, ...q.solution.rows.map((r) => r.explanation)];
    for (const field of fields) {
      const segments = field.split("$");
      assert.equal(segments.length % 2, 1, q.id);
      segments.forEach((part, index) => {
        if (index % 2 === 0) assert.doesNotMatch(part, /\\[a-z]+/, q.id);
        else {
          assert.ok(part.trim().length, q.id);
          assert.doesNotThrow(
            () => katex.renderToString(part, { throwOnError: true, trust: false, strict: "ignore" }),
            q.id,
          );
        }
      });
    }
  }
});

// Independent answer checks, one row per task with the four rounds side by side.
function checkKeys(set: QuestionBankQuestion[], keys: number[][]) {
  assert.equal(keys.length, 25);
  keys.forEach((row, task) => {
    assert.equal(row.length, 4);
    row.forEach((expected, round) => {
      const q = set[round * keys.length + task];
      const value = parseBankNumber(q.answer);
      assert.ok(value !== null && Math.abs(value - expected) < 1e-8, q.id);
      assert.equal(q.solution.audit?.row, 1, q.id);
      assert.equal(q.solution.audit?.value, value, q.id);
    });
  });
}

test("Bank keys agree with the worked values", () =>
  checkKeys(BANK_BATCH_5, [
    [(62 - 14) / 6, (70 - 25) / 9, (88 - 16) / 12, (43 - 8) / 5],
    [2 * 14, 2 * 18, 2 * 22, 2 * 26],
    [110 + 8 * 5, 55 + 10 * 3, 168 + 6 * 12, 108 + 9 * 8],
    [5 - 4, 7 - 9, 9 - 16, 11 - 25],
    [12, 16, 17, 18],
    [28 - 5, 54 - 10, 88 - 17, 130 - 26],
    [14, 18, 22, 26],
    [28 - 5, 54 - 7, 88 - 9, 130 - 11],
    [9 ** 2 + 5 ** 2, 12 ** 2 + 6 ** 2, 15 ** 2 + 7 ** 2, 19 ** 2 + 7 ** 2],
    [10 - 2, 14 - 3, 18 - 5, 22 - 7],
    [39 - 25, 67 - 49, 103 - 81, 147 - 121],
    [20, 45, 80, 125],
    [240 * 8, 360 * 8, 550 * 8, 420 * 8],
    [15000, 28000, 45000, 66000],
    [204 / 0.85, 270 / 0.75, 440 / 0.8, 273 / 0.65],
    [19, 25, 31, 37],
    [-2, -3, -5, -7],
    [3 / 7, 4 / 9, 5 / 11, 6 / 13],
    [63 + 4, 52 - 5, 71 + 6, 61 - 3],
    [24 - 18, 86 - 81, 92 - 74, 430 - 403],
    [560 - 216, 1260 - 640, 2376 - 1400, 4576 - 3024],
    [94 - 19, 96 - 25, 98 - 31, 102 - 37],
    [3, 5, 8, 7],
    [30 / 3, 56 / 4, 90 / 5, 132 / 6],
    [14, 18, 22, 26],
  ]));

test("Rush keys agree with the worked values", () =>
  checkKeys(rushMath, [
    [13, 15, 19, 22],
    [13 + 9, 15 + 6, 19 + 8, 22 + 7],
    [-2, -4, -3, -5],
    [7, 9, 11, 13],
    [14, 16, 20, 23],
    [9, 6, 8, 7],
    [63 + 2, 54 + 4, 88 + 3, 91 + 5],
    [81 - 7, 36 - 9, 64 - 11, 49 - 13],
    [4, 8, 6, 10],
    [2 * 81 - 7, 4 * 36 - 9, 3 * 64 - 11, 5 * 49 - 13],
    [104 / 2, 120 / 4, 152 / 8, 176 / 16],
    [48, 56, 90, 60],
    [27, 80, 147, 40],
    [8, 7.5, 9.5, 10],
    [7, 9, 11, 13],
    [23, 42, 41, 72],
    [13 / 20, 28 / 40, 32 / 50, 58 / 80],
    [5, 3, 6, 4],
    [50, 25, 20, 30],
    [20, 48, 45, 87.5],
    [9, 6, 8, 7],
    [77, 75, 71, 68],
    [7 * 4, 9 * 16, 11 * 9, 13 * 25],
    [6, 24, 15, 45],
    [11, 11, 16, 17],
  ]));

test("Challenge keys agree with the worked values", () =>
  checkKeys(challengeMath, [
    [16, 20, 12, 16],
    [13, 17, 19, 23],
    [5 * 14, 7 * 18, 8 * 20, 11 * 24],
    [15 + 3, 28 + 4, 40 + 5, 66 + 6],
    [19 * 2, 23 * 3, 33 * 5, 10 * 4],
    [21, 27, 30, 37],
    [-115, -266, -408, -880],
    [-1, -37, -97, -237],
    [8 ** 2, 10 ** 2, 11 ** 2, 14 ** 2],
    [-3, 0, 7, 14],
    [9 + 25, 16 + 49, 25 + 64, 36 + 121],
    [13 * 64, 17 * 64, 19 * 64, 23 * 64],
    [2 ** 2, 3 ** 2, 3 ** 2, 5 ** 2],
    [30, 24, 36, 24],
    [480, 620, 460, 800],
    [-8, -18, -29, -52],
    [825, 1035, 1140, 1455],
    [7 / 16, 11 / 23, 7 / 27, 27 / 40],
    [120, 210, 294, 132],
    [24, 18, 20, 18],
    [351, 259, 1395, 774],
    [32, 90, 176, 350],
    [12, 60, 120, 168],
    [8, 24, 30, 48],
    [24, 43, 50, 99],
  ]));
