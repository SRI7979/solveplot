import assert from "node:assert/strict";
import test from "node:test";
import { BANK_BATCH_2 } from "../src/content/question-bank-batch-2";
import { BANK_QUESTIONS, BANK_SKILLS } from "../src/content/question-bank";
import { gradeBankAnswer, parseBankNumber } from "../src/lib/question-bank-answer";
import { normalizeBankSession } from "../src/lib/question-bank-session";
import { EMPTY_BANK_PROGRESS, parseBankProgress, startBankAttempt } from "../src/lib/question-bank-progress";
const get = (n: number) => BANK_BATCH_2.find(q => q.id === `qb-${n.toString().padStart(3, "0")}`)!;
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const answer = (n: number) => parseBankNumber(get(n).answer)!;

test("second local batch adds 20 unique items without replacing the first batch", () => {
  assert.equal(BANK_BATCH_2.length, 20);
  const firstTwoBatches = BANK_QUESTIONS.filter(q => q.provenance.batch === "batch-1" || q.provenance.batch === "batch-2");
  assert.equal(firstTwoBatches.length, 40);
  assert.equal(new Set(firstTwoBatches.map(q => q.id)).size, 40);
  assert.equal(new Set(firstTwoBatches.map(q => q.prompt)).size, 40);
  assert.deepEqual(BANK_BATCH_2.map(q => q.id), Array.from({ length: 20 }, (_, n) => `qb-${n + 21}`.replace("qb-", "qb-0")));
  assert.deepEqual(new Set(BANK_BATCH_2.map(q => q.skillId)), new Set(BANK_SKILLS.map(s => s.id)));
  assert.deepEqual(["Easy", "Medium", "Hard"].map(d => BANK_BATCH_2.filter(q => q.difficulty === d).length), [6, 8, 6]);
  assert.equal(BANK_BATCH_2.filter(q => q.choices).length, 9);
  for (const q of BANK_BATCH_2) {
    assert.equal(q.provenance.kind, "original");
    assert.equal(q.provenance.batch, "batch-2");
    assert.equal(q.provenance.reviewStatus, "pending-user-review");
    assert.ok(q.provenance.references?.length);
    for (const reference of q.provenance.references!) {
      assert.equal(reference.usage, "skill-reference");
      assert.equal(new URL(reference.url).hostname, "satsuite.collegeboard.org");
    }
    assert.ok(q.prompt && q.hint && q.solution.idea && q.solution.mathRequired && q.solution.readResult);
    assert.ok(gradeBankAnswer(q, q.answer));
    if (q.choices) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.equal(q.choices.filter(c => gradeBankAnswer(q, c)).length, 1);
    } else assert.notEqual(parseBankNumber(q.answer), null);
  }
});

test("batch 2 algebra answers satisfy the original equations and integer limits", () => {
  close(39 + 6 * answer(21), 17 + 8 * answer(21));
  close(116 - answer(22) * (8 - 2), 80);
  close(9 * 0 + 4 * answer(23), 72);
  close(3 * answer(24) - 9 * 5, 0); // determinant zero, but constants not proportional
  assert.notEqual(17 * 9 / 3, 8);
  const allowed = Array.from({ length: 20 }, (_, i) => i).filter(n => 19 + 7 * n <= 85);
  assert.equal(answer(25), Math.max(...allowed));
});

test("batch 2 nonlinear answers respect domains, extrema and inverse inputs", () => {
  for (const x of [-8, -3, -1, 0, 1, 4, 10]) close((3 * x * x - 12) / (x + 2), 3 * x - 6);
  close(answer(26), 3 - (-6));
  const roots = [(3 - Math.sqrt(9 + 16)) / 2, (3 + Math.sqrt(9 + 16)) / 2];
  for (const x of roots) { assert.notEqual(x, 2); close(6 / (x - 2), x - 1); }
  close(answer(27), Math.max(...roots));
  // Completing the square proves the global maximum, not only sampled points.
  for (const x of [0, 1, 3, 5, 7, 10]) close(-2 * x * x + 20 * x + 7, 57 - 2 * (x - 5) ** 2);
  close(answer(28), 57);
  close(192 * .5 ** (answer(40) / 4), 24);
  assert.ok(answer(40) >= 0);
});

test("batch 2 data answers use units, original bases, least squares and conditional denominators", () => {
  close(answer(29) / 100 / 60, 4.2);
  close(240 * (1 + Number(get(30).answer.replace("%", "")) / 100), 318);
  assert.equal(answer(31), [12, 15, 17, 19, 20, 23, 40].sort((a, b) => a - b)[3]);
  const xs = [0, 2, 4, 6], ys = [5, 8, 14, 17];
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const mx = mean(xs), my = mean(ys);
  const slope = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0) / xs.reduce((sum, x) => sum + (x - mx) ** 2, 0);
  const intercept = my - slope * mx;
  close(answer(32), Number((16.4 - (slope * 5 + intercept)).toFixed(1)));
  // Enumerate ordered draws of distinct tokens, independently of the solution formula.
  const colors = [...Array(5).fill("blue"), ...Array(3).fill("orange"), ...Array(2).fill("white")];
  let outcomes = 0, bothBlue = 0;
  colors.forEach((c, i) => colors.forEach((d, j) => { if (i !== j) { outcomes++; if (c === "blue" && d === "blue") bothBlue++; } }));
  close(answer(33), bothBlue / outcomes);
  close(answer(34) / 1800, 40 / 200);
  assert.equal(get(35).solution.kind, "conceptual");
  assert.deepEqual(get(35).solution.rows, []);
  assert.match(get(35).answer, /cause.*tested conditions/);
  assert.match(get(35).solution.readResult, /do not.*every species/);
});

test("batch 2 geometry answers satisfy scale, angle, ratio and circle constraints", () => {
  close((answer(36) / 162) ** (2 / 3), 25 / 9);
  const x = (answer(37) - 4) / 7;
  close(answer(37), (2 * x + 10) + (3 * x + 12));
  assert.ok(180 - answer(37) > 0);
  const opposite = answer(38), adjacent = Math.sqrt(25 ** 2 - opposite ** 2);
  close(opposite / adjacent, 3 / 4);
  for (const [x0, y0] of [[5 + answer(39), -3], [5, -3 + answer(39)], [5 - answer(39), -3]]) close(x0 * x0 + y0 * y0 - 10 * x0 + 6 * y0, 15);
});

test("new IDs survive saved session and progress validation while guests remain restricted", () => {
  const session = { ids: ["qb-001", "qb-021", "qb-040"], index: 2, attempts: { "qb-040": "attempt-batch-two" }, stopwatchEnabled: true };
  assert.deepEqual(normalizeBankSession(session), session);
  const at = "2026-11-09T12:00:00.000Z";
  const progress = { ...EMPTY_BANK_PROGRESS, attempts: { "attempt-batch-two": { id: "attempt-batch-two", questionId: "qb-040", startedAt: at, updatedAt: at, answer: "12", elapsedMs: 1000, firstCheck: null, lastCheck: null, revealedAt: null } }, annotations: {} };
  assert.equal(parseBankProgress(JSON.stringify(progress)).attempts["attempt-batch-two"]?.questionId, "qb-040");
  assert.throws(() => startBankAttempt("guest", "qb-021"), /Sign in/);
  assert.throws(() => startBankAttempt("guest", "qb-040"), /Sign in/);
});
