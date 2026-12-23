import assert from "node:assert/strict";
import test from "node:test";
import { BANK_QUESTIONS } from "../src/content/question-bank";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import {
  mathItem,
  readingItems,
  rushOptions,
  rushStars,
  secondModule,
  shuffle,
  summarize,
  variants,
} from "../src/lib/study-tools";

const math = variants();
const bank = BANK_QUESTIONS.map(mathItem);
const pool = [...math, ...readingItems, ...bank];

test("practice items have unique ids, gradeable answers and explanations in both subjects", () => {
  assert.equal(new Set(pool.map((q) => q.id)).size, pool.length);
  for (const q of pool) {
    assert.ok(q.prompt.trim() && q.skill.trim() && q.why.trim(), q.id);
    assert.ok(["Easy", "Medium", "Hard"].includes(q.difficulty), q.id);
    assert.ok(gradeBankAnswer(q, q.answer), q.id);
    if (q.choices) {
      assert.equal(q.choices.filter((choice) => choice === q.answer).length, 1, q.id);
      for (const choice of q.choices) assert.equal(gradeBankAnswer(q, choice), choice === q.answer, q.id);
    }
    if (q.subject === "English") assert.ok(q.passage?.trim(), q.id);
  }
});

test("Rush awards pace stars only for correct answers and always credits a slow correct answer", () => {
  const pace = 30;
  const stars = (seconds: number) => rushStars({ correct: true, seconds }, pace);
  assert.deepEqual([1, 30, 31, 45, 46, 120].map(stars), [3, 3, 2, 2, 1, 1]);
  assert.equal(rushStars({ correct: false, seconds: 1 }, pace), 0);
  assert.equal(rushStars({ correct: true, seconds: 18 }, 120 / 7), 2);
});

test("Rush keeps prior personal bests in the five-minute all-levels setting", () => {
  const earlier = { subject: "Math", right: 12, total: 20, best: 3, at: "2026-06-10T11:00:00.000Z" };
  const standard = { ...earlier, right: 14, seconds: 300, level: "All levels" };
  const long = { ...earlier, right: 19, best: 14, seconds: 600, level: "Hard" };
  const short = { ...earlier, right: 4, total: 5, seconds: 120, level: "Hard" };
  const scores = [earlier, standard, long, short];
  const usual = rushOptions(pool, scores, 300, "All levels");
  assert.deepEqual(usual.scores, [earlier, standard]);
  assert.deepEqual(usual.questions, pool);
  const challenge = rushOptions(pool, scores, 120, "Hard");
  assert.deepEqual(challenge.scores, [short]);
  assert.deepEqual(
    challenge.questions,
    pool.filter((item) => item.difficulty === "Hard"),
  );
  assert.deepEqual(new Set(challenge.questions.map((q) => q.subject)), new Set(["English", "Math"]));
  assert.deepEqual(rushOptions(pool, scores, 120, "Medium").scores, []);
});

test("each original numeric variant satisfies its stated conditions and accepts equivalent fractions", () => {
  assert.equal(math.length, 48);
  assert.equal(new Set(math.map((q) => q.prompt)).size, math.length);
  for (const [index, q] of math.entries()) {
    assert.equal(q.id, "variant-" + index);
    const n = Number(q.answer);
    assert.ok(gradeBankAnswer(q, 2 * n + "/2"), q.id);
    assert.ok(!gradeBankAnswer(q, String(n + 1)), q.id);
    const [a, b, c] = q.prompt.match(/\d+/g)!.map(Number);
    switch (index % 6) {
      case 0:
        assert.equal(a + b * n, c, q.id);
        break;
      case 1:
        assert.equal(a * (100 + b), n * 100, q.id);
        break;
      case 2: {
        const x = (n + c) / 2;
        const y = n - x;
        assert.equal(a * x + y, b, q.id);
        assert.equal(y, x - c, q.id);
        break;
      }
      case 3:
        assert.equal(4 * (n - b), a * a, q.id);
        break;
      case 4:
        assert.equal((a + b) ** 2 - 4 * (c - n), 0, q.id);
        break;
      case 5:
        assert.equal(n * (100 + a) * (100 - b), c * 10000, q.id);
        break;
    }
  }
});

test("the fourth correct answer selects the higher adaptive module without reusing any questions", () => {
  for (const subject of [math, readingItems, [...bank, ...math]]) {
    const ids = subject.map((q) => q.id);
    const first = [
      ...subject.filter((q) => q.difficulty === "Easy").slice(0, 1),
      ...subject.filter((q) => q.difficulty === "Medium").slice(0, 4),
      ...subject.filter((q) => q.difficulty === "Hard").slice(0, 1),
    ];
    assert.equal(first.length, 6);
    for (const right of [0, 3, 4, 6]) {
      const second = secondModule(subject, first, right);
      assert.equal(second.length, 6);
      assert.ok(second.every((q) => q.difficulty === (right >= 4 ? "Hard" : "Easy")));
      assert.equal(new Set([...first, ...second].map((q) => q.id)).size, 12);
    }
    assert.deepEqual(
      subject.map((q) => q.id),
      ids,
    );
  }
});

test("short pools fill the adaptive module from the remaining difficulty levels and leave the bank untouched", () => {
  const mixed = [
    ...math.filter((q) => q.difficulty === "Hard").slice(0, 2),
    ...math.filter((q) => q.difficulty === "Medium"),
  ];
  const shuffled = shuffle(mixed);
  assert.deepEqual(shuffled.map((q) => q.id).sort(), mixed.map((q) => q.id).sort());
  const second = secondModule(mixed, mixed.slice(-6), 5);
  assert.equal(second.length, 6);
  assert.equal(second.filter((q) => q.difficulty === "Hard").length, 2);
});

test("review prioritizes weaker skills, keeps the last missed id and ignores unavailable questions", () => {
  const [first, second] = math.filter((q) => q.skill === "Linear equations");
  const [reading] = readingItems;
  const report = summarize(
    pool,
    [
      { id: first.id, correct: false },
      { id: second.id, correct: false },
      { id: reading.id, correct: true },
      { id: first.id, correct: true },
      { id: "removed", correct: false },
    ].map((event) => ({ ...event, at: "2026-12-22" })),
  );
  assert.deepEqual(
    report.map((r) => [r.id, r.right, r.total]),
    [
      [second.id, 1, 3],
      [reading.id, 1, 1],
    ],
  );
});
