import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "katex";
import { studyMath } from "../src/content/study-math";
import { BANK_QUESTIONS, BANK_SKILLS } from "../src/content/question-bank";
import { variants } from "../src/lib/study-tools";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import { splitMathText } from "../src/lib/math-text";

test("Guest math adds three levels in each of eight skills, without reusing bank or variant questions", () => {
  const generated = variants().filter((q) => q.id.startsWith("variant-"));
  const existing = [...generated, ...BANK_QUESTIONS];
  const ids = new Set(existing.map((q) => q.id));
  const prompts = new Set(existing.map((q) => q.prompt));
  assert.equal(studyMath.length, 24);
  const skills = new Set(studyMath.map((q) => q.skill));
  assert.equal(skills.size, 8);
  for (const skill of skills) {
    assert.ok(BANK_SKILLS.some((s) => s.title === skill));
    assert.ok(!generated.some((q) => q.skill === skill));
    assert.deepEqual(
      studyMath
        .filter((q) => q.skill === skill)
        .map((q) => q.difficulty)
        .sort(),
      ["Easy", "Hard", "Medium"],
    );
  }
  for (const q of studyMath) {
    assert.equal(q.subject, "Math");
    assert.ok(q.id && !ids.has(q.id), q.id);
    assert.ok(q.prompt && !prompts.has(q.prompt), q.prompt);
    ids.add(q.id);
    prompts.add(q.prompt);
    assert.ok(q.why);
    for (const text of [
      q.prompt,
      q.why,
      q.method ?? "",
      ...(q.choices ?? []),
    ]) {
      for (const part of splitMathText(text)) {
        if (part.type === "math")
          renderToString(part.value, { throwOnError: true });
        else assert.ok(!part.value.includes("$"), part.value);
      }
    }
  }
});

test("Multiple-choice keys are unique and match the solved options", () => {
  const keys: Record<string, number> = {
    "map-scale": 1, // 7.5 × 0.32 km
    "sheet-density": 1, // 4,000 cm³ × 1.8 g/cm³
    "clock-offset": 3, // subtract a constant, so spread is unchanged
    "combined-mean": 2, // (19 × 40 + 28 − 12 × 35) / 8
    "habitat-survey": 1, // 20 of 50
    "exhibit-overlap": 0, // 25 of 55
    "starting-population": 0, // t = 0
    "transformed-minimum": 1, // 2x + 1 = 7, y = 3 + 8
    "combine-lengths": 0, // 8x − 12 + 5x + 5
    "fourth-power": 3, // cancel x − 2 after factoring twice
    trapezoid: 3, // 11 × 5
    "open-box": 2, // 5 × 5 × 15
    complement: 0, // cos B = sin A
    altitude: 3, // legs 15 and 20
    wheel: 2, // 3 × 32π
    tangent: 2, // 3 + (3/4) × 5
  };
  const questions = studyMath.filter((q) => q.choices);
  assert.equal(questions.length, Object.keys(keys).length);
  for (const q of questions) {
    const choices = q.choices!;
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
    const expected = keys[q.id.slice(6)];
    choices.forEach((choice, i) =>
      assert.equal(gradeBankAnswer(q, choice), i === expected, q.id),
    );
  }
});
test("Student-produced answers match the calculations and accept equivalent fractions", () => {
  const expected: Record<string, number> = {
    "print-run": (900 - (10 * 90) / 5) / (90 / 5 + 72 / 6),
    "rainfall-range": 17 - 6,
    chorus: (40 - 16) / 40,
    "exponential-ratio": Math.cbrt(486 / 18),
    coefficient: 2 * (12 / 3) - 3 * ((7 + 3) / 2),
    "wax-casts": (4 ** 2 * 12) / ((4 * 2 ** 3) / 3),
    diagonal: Math.sqrt(41 ** 2 - 9 ** 2),
    sector: (360 * 30) / 12 ** 2,
  };
  const questions = studyMath.filter((q) => !q.choices);
  assert.equal(questions.length, Object.keys(expected).length);
  for (const q of questions) {
    const value = expected[q.id.slice(6)];
    assert.ok(gradeBankAnswer(q, String(value)), q.id);
    assert.ok(gradeBankAnswer(q, String(value * 10) + "/10"), q.id);
    assert.ok(!gradeBankAnswer(q, String(value + 1)), q.id);
  }
});
