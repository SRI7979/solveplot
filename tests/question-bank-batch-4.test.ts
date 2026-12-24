import assert from "node:assert/strict";
import test from "node:test";
import { BANK_BATCH_4 } from "../src/content/question-bank-batch-4";
import { BANK_QUESTIONS, BANK_SKILLS } from "../src/content/question-bank";
import { gradeBankAnswer, parseBankNumber } from "../src/lib/question-bank-answer";

test("all new questions have unique prompts, graded answer keys and skill coverage", () => {
  const items = BANK_QUESTIONS.filter((q) => q.provenance.batch === "batch-4");
  assert.equal(items.length, 130);
  assert.equal(new Set(BANK_QUESTIONS.map((q) => q.prompt)).size, BANK_QUESTIONS.length);
  assert.deepEqual(new Set(items.map((q) => q.skillId)), new Set(BANK_SKILLS.map((s) => s.id)));
  for (const q of items) {
    if (q.choices) {
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.deepEqual(
        q.choices.filter((c) => gradeBankAnswer(q, c)),
        [q.answer],
        q.id,
      );
    } else assert.notEqual(parseBankNumber(q.answer), null, q.id);
    assert.ok(q.solution.mathSolution && q.solution.readResult && q.hint, q.id);
  }
});

test("bank answers agree with independent calculations in ID order", () => {
  const expected = [
    // Linear equations, functions, systems and inequalities
    (314 - 26) / 18,
    3 * 5 - 2,
    (405 * 2) / 5 / 9,
    (-32 - 3) / -5,
    (95 - 7 + 8) / 2,
    105 - 96,
    44.8 - 16.8,
    17 - 11 * 3,
    840 / 12,
    2.5 * 14 - 13,
    60 + 11 * 3,
    7 * 3 + 5,
    (35 - 8) / 3,
    1 / (4 / 7),
    18 - 15,
    0 + 5,
    30 / 10,
    -12 / 8,
    83 - (14 * 83 - 982) / 6,
    (8 - 5 * 4) / -2,
    2 * 2 + 5 * 6,
    -3 * 4,
    24 / 0.15,
    (50 - 0.12 * 250) / 0.2,
    128 / 8,
    Math.ceil(37 / 4),
    Math.floor(35 / 5) + 1,
    8 + 3,
    Math.floor(1445 / 42),
    430 - 337,
    // Expressions and nonlinear functions
    14 - 4,
    (3 - 7) * (2 + 5) - 6,
    10 ** 2 + 3 ** 2,
    (-1) ** 3 * 5,
    12 - 5,
    -6 * 8,
    54 - 81 + 18 + 11,
    36 / 4,
    25 ** 2 - 13 ** 2,
    12 / 3,
    -7 + 6,
    36 - 2,
    6 + Math.sqrt(49),
    -13,
    4 * (20 / 8) ** 2,
    7 - 2,
    -20 / 5,
    11 - -3,
    1 + 16,
    Math.log(65536) / Math.log(4) - 1,
    Math.sqrt(36),
    2 * (15 + 12),
    2,
    3 - 7,
    160 * 27,
    50 + 7,
    100 * (4 / 5) ** 2,
    (Math.sqrt(Math.sqrt(1.4641)) - 1) * 100,
    20,
    45 / 3 ** 2,
    36 / 2,
    3 + 2,
    3 * 2 - 5,
    Math.log2(640 / 80) * 6,
    // Rates, percentages and data analysis
    8 * 7.5,
    2400 / 60,
    840 * 1.5,
    90 / 8,
    16 * 250,
    6500 / 1000,
    (640 * 35) / 100,
    (378 * 100) / 84,
    125 * 0.88 - 100,
    100 - 100 / 1.6,
    600 - 108 / 0.24,
    100 * (144 / 120 - 1),
    90 - 67,
    (864 + 696) / 20,
    2,
    78 + 48,
    6 * 3,
    54 / 4,
    71 + 53,
    51 - 56,
    12 / 4,
    8 * 1000,
    96 - 90,
    1 / 5,
    14 / 50,
    1 - 0.2 ** 2,
    (24 * 2) / 3,
    35 / 200,
    1200 * 0.325,
    57 - 4,
    28.5 - 25.1,
    0.41 * 8500,
  ];
  assert.equal(expected.length, 96);
  expected.forEach((n, i) => {
    const q = BANK_BATCH_4[i];
    assert.ok(Math.abs(Number(q.answer) - n) < 1e-7, q.id);
  });
  assert.deepEqual(
    BANK_BATCH_4.slice(96).map((q) => q.choices?.indexOf(q.answer)),
    [2, 0, 3, 1],
  );
});
