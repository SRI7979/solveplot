import assert from "node:assert/strict";
import test from "node:test";
import { shuffled } from "../src/lib/shuffled";
import { studyStreak } from "../src/lib/question-bank-progress";
import { domains, englishQuestions } from "../src/content/english";
import { intervals, quizOptions, vocabulary } from "../src/content/vocabulary";
import { distance, plusDays, schedule, score, splitTotal, type PlanSettings } from "../src/lib/study-plan";

const settings: PlanSettings = {
  date: "2027-04-15",
  math: 490,
  english: 740,
  goal: 1490,
  days: [1, 3, 5],
  minutes: 35,
};

test("English practice has unique questions, four distinct choices and a supported key", () => {
  assert.equal(new Set(englishQuestions.map((q) => q.id)).size, englishQuestions.length);
  assert.deepEqual(new Set(englishQuestions.map((q) => q.domain)), new Set(domains));
  for (const q of englishQuestions) {
    assert.ok(q.passage.trim() && q.prompt.trim() && q.hint.trim() && q.explanation.trim(), q.id);
    assert.equal(new Set(q.choices).size, 4, q.id);
    assert.ok(q.choices[q.correct], q.id);
    if (q.table)
      assert.ok(
        q.table.rows.every((row) => row.length === q.table?.headers.length),
        q.id,
      );
  }
});

test("a vocabulary quiz always has one answer and three distinct distractors of the same part of speech", () => {
  assert.deepEqual(intervals, [1, 3, 7, 14, 30]);
  assert.equal(new Set(vocabulary.map(([word]) => word)).size, vocabulary.length);
  vocabulary.forEach(([word, kind, , sentence], index) => {
    assert.ok(sentence.toLowerCase().includes(word), word);
    for (let round = 0; round < 12; round++) {
      const options = quizOptions(index, round);
      assert.equal(options.filter(([term]) => term === word).length, 1);
      assert.equal(new Set(options.map((option) => option[2])).size, 4);
      assert.ok(options.every((option) => option[1] === kind));
    }
  });
});

test("section changes keep a typed SAT total in range and adjust in tens", () => {
  assert.equal(score(319, 200, 800), 320);
  assert.deepEqual(splitTotal(1300, 720, 600), { math: 710, english: 590 });
  for (let total = 300; total <= 1700; total += 10) {
    const { math, english } = splitTotal(total, 770, 250);
    assert.ok([math, english].every((n) => n % 10 === 0 && n >= 200 && n <= 800));
    assert.equal(math + english, score(total, 400, 1600));
  }
});

test("the planner schedules only selected weekdays, finishes before test day and sums the available minutes", () => {
  const start = "2027-03-10";
  assert.equal(plusDays("2028-02-28", 1), "2028-02-29");
  assert.equal(distance(start, plusDays(start, 7)), 7);
  for (const minutes of [5, 19, 20, 30, 46, 180]) {
    const plan = Array.from({ length: 8 }, (_, i) => schedule({ ...settings, minutes }, start, i)).flat();
    assert.equal(plan.length, 16);
    assert.equal(new Set(plan.map((day) => day.key)).size, plan.length);
    for (const day of plan) {
      assert.ok(day.key < settings.date && day.key >= start);
      assert.ok(settings.days.includes(new Date(day.key + "T12:00:00").getDay()));
      assert.equal(
        day.tasks.reduce((sum, task) => sum + task.time, 0),
        minutes,
      );
      assert.ok(day.tasks.every((task) => task.time > 0 && task.href.startsWith("/")));
    }
    assert.ok(plan.filter((day) => day.tasks[0].subject === "Math").length > plan.length / 2);
  }
  assert.deepEqual(schedule({ ...settings, days: [] }, start, 0), []);
  assert.deepEqual(schedule(settings, settings.date, 0), []);
});

test("a practice shuffle preserves every question and leaves the catalog order untouched", () => {
  const original = Object.freeze(["a", "b", "c", "d"]);
  const round = shuffled(original);
  assert.notEqual(round, original);
  assert.deepEqual(round.sort(), original);
  assert.deepEqual(shuffled([]), []);
});

test("the combined streak counts each practice day once and allows a break until today ends", () => {
  const math = ["2026-12-01", "2026-12-03", "2026-12-04"];
  const reading = ["2026-12-02", "2026-12-03", "2026-12-05"];
  const days = new Set([...math, ...reading]);
  assert.equal(studyStreak(days, new Date("2026-12-05T14:00Z")), 5);
  assert.equal(studyStreak(days, new Date("2026-12-06T20:00Z")), 5);
  assert.equal(studyStreak(days, new Date("2026-12-07T01:00Z")), 0);
});
