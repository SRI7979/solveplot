import assert from "node:assert/strict";
import { test } from "node:test";
import { domains, englishQuestions } from "../src/content/english";
import {
  englishGroups,
  englishUnits,
  englishHref,
  type EnglishUnit,
} from "../src/content/english-lessons";
import {
  readSlide,
  moveToSlide,
  checkAnswer,
  score,
  emptyEntry,
  complete,
  report,
  suggest,
  type EnglishProgress,
} from "../src/app/learn/english-progress";

test("English lessons cover all reading and writing domains with unique guided passages and checkpoints", () => {
  assert.deepEqual(
    englishGroups.map((g) => g.domain),
    domains,
  );
  assert.equal(
    new Set(englishUnits.map(englishHref)).size,
    englishUnits.length,
  );
  const passages = new Set<string>();
  for (const unit of englishUnits) {
    assert.equal(unit.questions.length, unit.checkpoint ? 4 : 2);
    for (const [index, q] of unit.questions.entries()) {
      assert.ok(
        q.prompt &&
          q.passage &&
          q.hint &&
          q.explanation &&
          q.choices[q.correct],
      );
      assert.equal(new Set(q.choices).size, q.choices.length);
      assert.ok(!passages.has(q.passage));
      passages.add(q.passage);
      if (index === 0 && !unit.checkpoint) {
        const { activity } = q;
        assert.ok(activity && activity.task && activity.reason);
        assert.ok(activity.phrases.includes(activity.target));
        assert.equal(new Set(activity.phrases).size, 3);
        for (const phrase of activity.phrases)
          assert.equal(q.passage.split(phrase).length, 2, phrase);
      } else
        assert.equal(
          englishQuestions.find((item) => item === q)?.domain,
          unit.domain,
        );
    }
  }
});
const answers = (unit: EnglishUnit) =>
  unit.questions.map((q) => ({ choice: q.correct, checked: true }));
test("English progress resumes the most recent unfinished work and suggests a checkpoint after two lessons", () => {
  const [one, two, checkpoint, next] = englishUnits;
  const progress: EnglishProgress = {};
  assert.equal(suggest(progress).next, one);
  progress[two.slug] = { ...emptyEntry, step: 1, updatedAt: 1 };
  assert.equal(suggest(progress).next, two);
  progress[one.slug] = { ...emptyEntry, step: 2, updatedAt: 2 };
  assert.equal(suggest(progress).next, one);
  assert.equal(complete(one, progress[one.slug]!).finished, undefined);
  for (const unit of [one, two])
    progress[unit.slug] = complete(unit, {
      ...emptyEntry,
      answers: answers(unit),
    });
  assert.equal(suggest(progress).next, checkpoint);
  progress[checkpoint.slug] = complete(checkpoint, {
    ...emptyEntry,
    answers: answers(checkpoint),
  });
  assert.equal(suggest(progress).next, next);
  assert.equal(
    report(progress).progress.checkpoints[englishGroups[0].id].correct,
    4,
  );
});
test("First-try results exclude assisted answers and replay preserves the best score", () => {
  const unit = englishUnits[0];
  const firstAnswers = answers(unit);
  firstAnswers[1].choice = -1;
  const first = complete(unit, {
    ...emptyEntry,
    answers: [
      { ...firstAnswers[0], assisted: true, hint: false },
      firstAnswers[1],
    ],
  });
  assert.equal(first.firstTry, 0);
  assert.equal(first.best, 1);
  const retry = complete(unit, { ...first, answers: answers(unit) });
  assert.equal(retry.firstTry, 0);
  assert.equal(retry.best, 2);
  assert.equal(complete(unit, { ...retry, answers: firstAnswers }).best, 2);
  assert.equal(report({ [unit.slug]: retry }).scoredQuestions, 2);
});

test("The explorer precedes the original lesson draft and checkpoints open directly on questions", () => {
  const [lesson, , checkpoint] = englishUnits;
  assert.equal(readSlide(lesson, emptyEntry).intro, true);
  const clue = moveToSlide(lesson, emptyEntry, 1);
  assert.equal(readSlide(lesson, clue).pick, true);
  assert.equal(
    readSlide(lesson, {
      ...emptyEntry,
      answers: [{ phrase: "barely changed" }],
    }).pick,
    true,
  );
  assert.equal(readSlide(lesson, { ...emptyEntry, step: 1 }).slide, 2);
  assert.equal(readSlide(lesson, { ...emptyEntry, step: 2 }).index, 1);
  for (let i = 0; i < 4; i++) {
    const slide = readSlide(checkpoint, moveToSlide(checkpoint, emptyEntry, i));
    assert.equal(slide.index, i);
    assert.equal(slide.intro || slide.pick, false);
  }
});
test("Corrections and revealed answers allow completion but do not inflate first-try accuracy", () => {
  const unit = englishUnits[0];
  const [guided, practice] = unit.questions;
  const wrong = checkAnswer(
    { choice: (guided.correct + 1) % guided.choices.length },
    guided.correct,
  );
  assert.equal(wrong.misses, 1);
  assert.equal(wrong.wrong, true);
  const corrected = checkAnswer(
    { ...wrong, choice: guided.correct },
    guided.correct,
  );
  assert.equal(corrected.checked, true);
  assert.equal(corrected.wrong, false);
  const entry = complete(unit, {
    ...emptyEntry,
    answers: [
      corrected,
      { checked: true, choice: practice.correct, revealed: true },
    ],
  });
  assert.ok(entry.finished);
  assert.equal(entry.firstTry, 0);
  assert.equal(score(unit, entry), 0);
});
