import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimate,
  missedItems,
  streak,
  studyDays,
  taskId,
  tutorDraft,
  weeklyReview,
} from "../src/lib/practice-insights";
import { readingItems, variants, type Result } from "../src/lib/study-tools";
import { schedule } from "../src/lib/study-plan";

const today = "2027-01-03";
const pool = [...readingItems, ...variants()];
const attempt = (id: string, day = today, correct = false): Result => ({
  id,
  correct,
  at: new Date(day + "T12:00:00").toISOString(),
});
const a = attempt(readingItems[0].id);
const older = attempt(a.id, "2026-12-31");
const plan = {
  start: today,
  settings: {
    date: "2027-02-01",
    math: 550,
    english: 610,
    goal: 1300,
    minutes: 30,
    days: [0, 1, 2, 3, 4, 5, 6],
  },
  done: [] as string[],
};

test("a later miss reopens a reviewed question without duplicating the entry", () => {
  const notes = { [a.id]: { masteredAt: "2027-01-01T00:00:00.000Z" } };
  assert.equal(missedItems([older], notes, today)[0].done, true);
  const result = missedItems([older, a], notes, today);
  assert.equal(result.length, 1);
  assert.equal(result[0].dueNow, true);
  assert.equal(missedItems([a], { [a.id]: { due: "2027-01-04" } }, today)[0].dueNow, false);
});
test("streak and activity use distinct local dates and allow the student to study later today", () => {
  const yesterday = attempt("b", "2027-01-02", true);
  const events = [older, attempt("c", "2027-01-01"), yesterday, yesterday];
  assert.equal(streak(events, today), 3);
  assert.equal(streak([...events, a], today), 4);
  assert.equal(streak([older], today), 0);
  assert.deepEqual(studyDays([...events, a], today, 2), [
    { date: "2027-01-02", right: 2, total: 2 },
    { date: today, right: 0, total: 1 },
  ]);
});
test("practice estimate takes the latest response to up to forty distinct items", () => {
  const events = Array.from({ length: 41 }, (_, i) => attempt("q" + i, "2027-01-01", true));
  assert.equal(estimate(Array(16).fill(a)).score, null);
  assert.equal(estimate(events).count, 40);
  assert.equal(estimate(events.slice(0, 12)).score, 800);
  assert.equal(estimate([...events.slice(0, 12), attempt("q0")]).count, 12);
  assert.ok(estimate([...events.slice(0, 12), attempt("q0")]).score! < 800);
  assert.equal(estimate(events.map((e) => ({ ...e, correct: false }))).score, 200);
});
test("planner uses existing weekly slots, respects deadlines, completed days and snoozes", () => {
  const session = schedule(plan.settings, today, 0)[0];
  const review = taskId(today, session.tasks.at(-1)!);
  assert.deepEqual(Object.keys(weeklyReview(plan, today, pool, [a], {}, {})), [review]);
  assert.deepEqual(weeklyReview(plan, today, pool, [a], { [a.id]: { due: "2027-02-01" } }, {}), {});
  assert.deepEqual(
    weeklyReview(plan, today, pool, [a], { [a.id]: { masteredAt: "2027-01-04T00:00:00Z" } }, {}),
    {},
  );
  // A date within three days changes the planner to final review. Use that schedule's actual task ids.
  const settings = { ...plan.settings, date: "2027-01-04" };
  const limited = {
    ...plan,
    settings,
    done: schedule(settings, today, 0)[0].tasks.map((t) => taskId(today, t)),
  };
  assert.deepEqual(weeklyReview(limited, today, pool, [a], {}, {}), {});
  const catches = weeklyReview({ ...plan, start: "2026-12-30" }, today, pool, [a], {}, {});
  assert.equal(Object.values(catches)[0].href, "/study/sets?question=" + a.id);
  assert.ok(Object.values(catches).some((slot) => slot.name.startsWith("Catch up")));
  assert.ok(Object.keys(catches).every((k) => k.slice(0, 10) >= today && k.slice(0, 10) < "2027-01-10"));
});
test("tutor drafts include evidence and student explanation without the answer key", () => {
  const q = readingItems.find((q) => q.table)!;
  const draft = tutorDraft(q, "teach", "My example");
  assert.ok(draft.includes(q.prompt) && draft.includes(q.table!.caption) && draft.includes("My example"));
  assert.equal(draft.includes(q.why), false);
});
