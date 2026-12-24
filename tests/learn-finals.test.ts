import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { finalLength } from "../src/app/learn/final/finals";
import { finalItems } from "../src/content/learn-finals";
import { englishLessons } from "../src/content/english-lessons";
import { LESSONS } from "../src/lib/learn-catalog";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import { splitMathText } from "../src/lib/math-text";

for (const track of ["sat", "desmos", "english"] as const) {
  test(track + " final covers the course and every item grades and renders", () => {
    const items = finalItems(track);
    const lessons = track === "english" ? englishLessons : LESSONS.filter((l) => l.path === track);
    assert.equal(items.length, finalLength);
    assert.equal(new Set(items.map((q) => q.id)).size, finalLength);
    assert.deepEqual(
      new Set(items.map((q) => q.href)),
      new Set(lessons.map((l) => (track === "english" ? "/learn/english/" : "/learn/") + l.slug)),
    );
    for (const q of items) {
      assert.ok(q.why.length > 50, q.id);
      assert.ok(gradeBankAnswer(q, q.answer), q.id);
      assert.ok(!gradeBankAnswer(q, ""), q.id);
      if (q.choices) {
        assert.equal(q.choices.length, 4);
        assert.equal(new Set(q.choices).size, 4);
        assert.equal(q.choices.filter((option) => gradeBankAnswer(q, option)).length, 1, q.id);
      }
      if (q.subject === "English") {
        assert.ok(q.passage && q.choices);
        continue;
      }
      for (const text of [q.prompt, q.why, ...(q.choices ?? [])]) {
        for (const part of splitMathText(text))
          if (part.type === "math") katex.renderToString(part.value, { throwOnError: true });
      }
    }
  });
}
test("SAT Math final numerical answers and equations satisfy the original conditions", () => {
  const a = finalItems("sat").map((q) => Number(q.answer));
  assert.equal(a[0] * 6 + 14, 98);
  assert.equal(a[1] + ((270 - 420) / 5) * 3, 420);
  assert.equal(((47 + a[2]) / 2) * 12 + ((47 - a[2]) / 2) * 7, 454);
  assert.equal(a[3] * 1.25 * 0.8, 76);
  assert.equal(a[4], Math.max(...Array.from({ length: 31 }, (_, i) => i * (60 - 2 * i))));
  assert.equal((4 + 7 + 8 + 11 + a[6]) / 5, 8 + 3);
  assert.equal(a[7] ** 2, 2 * 98);
  assert.equal((a[8] / 2) ** 2 + (4 + 2) ** 2, 100);
  assert.equal(a[10] / Math.hypot(20, a[10]), 3 / 5);
  const coeff = a[11] + 1 - 5 - 6;
  assert.equal(2 ** 3 + coeff * 4 - 5 * 2 + 6, 0);
});
test("Desmos final numeric answers match the plotted coordinates and fitted coefficients", () => {
  const a = finalItems("desmos").map((q) => Number(q.answer));
  assert.equal(a[0], 2 * (-4) ** 2 - 3 * -4 + 1);
  assert.equal(a[3], (a[3] - 8) ** 2 - 4);
  assert.equal(a[4] * (5 - 2) ** 2 + 3, -15);
  assert.equal(a[6], (43 - 2 * 15 + 3) / (2 * 2 ** 2));
  assert.equal(a[8], 90 - 2 * (4 - 6) ** 2);
  assert.equal(a[9] ** 3 - 5 * a[9] ** 2 + 2 * a[9], 10);
  assert.equal(a[11], Math.hypot(12, 16) / 2 + (-8 + 4) / 2);
});
