import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "katex";
import { DECEMBER_QUESTIONS } from "../src/content/december-predictions";
import { BANK_QUESTIONS, BANK_SKILLS } from "../src/content/question-bank";
import { studyMath } from "../src/content/study-math";
import { readingRemixes } from "../src/content/study-remix";
import { splitMathText } from "../src/lib/math-text";
import { gradeBankAnswer, parseBankNumber } from "../src/lib/question-bank-answer";
import { remixQuestion } from "../src/lib/study-remix";
import { mathItem, readingItems, variants, type Item } from "../src/lib/study-tools";

const math = [
  ...BANK_QUESTIONS.map(mathItem),
  ...DECEMBER_QUESTIONS.map(mathItem),
  ...studyMath,
  ...variants(),
];

function checkItem(item: Item) {
  assert.ok(item.id && item.prompt && item.why && item.answer, item.id);
  assert.ok(gradeBankAnswer(item, item.answer), item.id);
  assert.ok(!gradeBankAnswer(item, ""), item.id);
  if (item.choices) {
    assert.equal(item.choices.length, 4, item.id);
    assert.equal(new Set(item.choices).size, 4, item.id);
    assert.deepEqual(
      item.choices.filter((c) => gradeBankAnswer(item, c)),
      [item.answer],
      item.id,
    );
  } else {
    const answer = parseBankNumber(item.answer);
    assert.ok(answer !== null, item.id);
    assert.ok(!gradeBankAnswer(item, String(answer + 1)), item.id);
  }
}

function checkSet(source: Item) {
  const before = structuredClone(source);
  const seen = new Set([source.passage || source.prompt]);
  const ids = new Set([source.id]);
  for (let i = 0; i < 3; i++) {
    const item = remixQuestion(source, i);
    const text = item.passage || item.prompt;
    assert.ok(!seen.has(text), source.id + " " + text);
    seen.add(text);
    assert.ok(!ids.has(item.id), item.id);
    ids.add(item.id);
    assert.deepEqual(item, remixQuestion(source, i));
    assert.equal(item.subject, source.subject);
    assert.equal(item.skill, source.skill);
    if (source.subject === "Math") assert.equal(item.difficulty, source.difficulty);
    else assert.ok(item.passage && item.choices);
    checkItem(item);
  }
  assert.deepEqual(source, before);
}

test("Three deterministic same-skill remixes cover the Math bank, test forms, and local practice pools", () => {
  for (const skill of BANK_SKILLS)
    assert.ok(
      math.some((q) => q.skill === skill.title),
      skill.title,
    );
  math.forEach(checkSet);
});

test("English questions rotate through three distinct passages and keep their skill and table data", () => {
  const all = [...readingItems, ...readingRemixes];
  assert.equal(new Set(all.map((q) => q.passage)).size, all.length);
  all.forEach(checkSet);
  for (const q of readingRemixes) {
    checkItem(q);
    if (q.skill === "Quantitative evidence") assert.ok(q.table, q.id);
  }
});

test("Remix math is valid inline notation", () => {
  const checked = new Set<string>();
  for (const source of math)
    for (let turn = 0; turn < 3; turn++) {
      const item = remixQuestion(source, turn);
      for (const text of [item.prompt, item.why, ...(item.choices ?? [])]) {
        for (const part of splitMathText(text)) {
          if (part.type === "math") {
            if (!checked.has(part.value)) renderToString(part.value, { throwOnError: true });
            checked.add(part.value);
          } else assert.ok(!part.value.includes("$"), part.value);
        }
      }
    }
  assert.ok(checked.size > 20);
});

test("Quadratic remixes give the vertex height or a line tangent to the parabola", () => {
  for (const source of variants().filter((q) => q.skill === "Quadratics")) {
    for (let i = 0; i < 3; i++) {
      const item = remixQuestion(source, i);
      const [linear, offset, slope] = Array.from(item.prompt.matchAll(/(\d+)x\+(\d+)|(\d+)x\+b/g)).flatMap(
        (s) => s.slice(1).filter(Boolean).map(Number),
      );
      if (source.difficulty === "Medium") {
        const x = linear / 2;
        assert.equal(Number(item.answer), -x * x + linear * x + offset);
      } else {
        const discriminant = (linear + slope) ** 2 - 4 * (offset - Number(item.answer));
        assert.equal(discriminant, 0, item.id);
      }
    }
  }
});
test("Probability variants use the requested population and accept equivalent fractions", () => {
  const source = studyMath.find(
    (q) => q.skill === "Probability and conditional probability" && q.difficulty === "Hard",
  )!;
  const numeric = { ...source, choices: undefined };
  for (let i = 0; i < 36; i++) {
    const item = remixQuestion(numeric, i);
    const counts = item.prompt.match(/\d+/g)!.map(Number);
    if (i % 3 === 1) {
      const [first, markedA, second, markedB] = counts;
      assert.ok(gradeBankAnswer(item, String(markedA * markedB) + "/" + first * second), item.id);
    } else {
      const [total, spanish, french] = counts;
      assert.ok(gradeBankAnswer(item, String(spanish + french - total) + "/" + spanish), item.id);
    }
  }
});
