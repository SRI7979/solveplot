import { summarize, type Item, type Result } from "./study-tools";
import { dateKey, plusDays, distance, schedule, type PlanSettings } from "./study-plan";
import { moduleScore } from "./prediction-score";

export type Note = { reason?: string; note?: string; masteredAt?: string; due?: string };
export type Notes = Record<string, Note>;
export const reasons = ["Concept gap", "Calculation", "Misread", "Time pressure", "Guess"];
export function missedItems(events: Result[], notes: Notes, today: string) {
  const missed = new Map<string, Result>();
  for (const e of events) if (!e.correct) missed.set(e.id, e);
  return Array.from(missed.values())
    .reverse()
    .map((e) => {
      const note = notes[e.id];
      const done = !!note?.masteredAt && note.masteredAt >= e.at;
      const due = note?.due || dateKey(new Date(e.at));
      return { ...e, done, due, dueNow: !done && due <= today };
    });
}
export function studyDays(events: Result[], today: string, n = 14) {
  const days = new Map<string, { date: string; total: number; right: number }>();
  for (let i = n - 1; i >= 0; i--) {
    const date = plusDays(today, -i);
    days.set(date, { date, total: 0, right: 0 });
  }
  for (const e of events) {
    const day = days.get(dateKey(new Date(e.at)));
    if (day) {
      day.total++;
      if (e.correct) day.right++;
    }
  }
  return [...days.values()];
}
export function streak(events: Result[], today: string) {
  const active = new Set(events.map((e) => dateKey(new Date(e.at))));
  let count = 0;
  let date = active.has(today) ? today : plusDays(today, -1);
  while (active.has(date)) {
    count++;
    date = plusDays(date, -1);
  }
  return count;
}
// Use each distinct question once. This is a practice projection, not an equated test.
export function estimate(events: Result[]) {
  const samples = [...new Map(events.map((e) => [e.id, e])).values()]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 40);
  const correct = samples.filter((e) => e.correct).length;
  return {
    count: samples.length,
    score: samples.length >= 12 ? moduleScore(correct, samples.length) * 2 : null,
  };
}
export function tutorDraft(q: Item, mode: "remix" | "mistake" | "teach" | "method", answer?: string) {
  const prompt = {
    remix:
      "Write a different SAT practice problem testing the same skill. Change the context and numbers. Let me try it before you reveal the answer.",
    mistake: answer
      ? "Explain why my answer does not work. Identify a likely mistake and show how to check the correct answer."
      : "I missed this question. Explain how to check the correct answer and avoid the most common mistake.",
    teach:
      "Act as a student. Evaluate my explanation, point out a gap and ask me one specific follow-up question.",
    method: "Show two ways to solve this. Explain which one is faster and why.",
  }[mode];
  return [
    prompt,
    q.passage,
    q.table ? JSON.stringify(q.table) : null,
    q.prompt,
    q.choices?.join(" / "),
    answer ? (mode === "teach" ? "My explanation: " : "My answer: ") + answer : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export type SkillRef = Pick<Item, "id" | "skill" | "subject">;
export type ReviewSlot = { name: string; href: string; subject: string };
export type ReviewSchedule = Record<string, ReviewSlot>;
export function taskId(day: string, task: ReviewSlot) {
  return day + ":" + task.href + ":" + task.name;
}

// Replace existing slots, never add minutes. Snapshot the actual drill so completing a
// question cannot silently change the plan or relabel a completed task.
export function weeklyReview(
  plan: { start: string; settings: PlanSettings; done: string[] },
  today: string,
  pool: SkillRef[],
  log: Result[],
  notes: Notes,
  previous: ReviewSchedule,
) {
  const first = Math.max(0, Math.floor(distance(plan.start, today) / 7) - 1);
  const horizon = plusDays(today, 7);
  const days = [0, 1, 2].flatMap((i) => schedule(plan.settings, plan.start, first + i));
  const slots: ReviewSchedule = {};
  const queue: ReviewSlot[] = [];
  const reserved = new Set<string>();
  const index = new Map(pool.map((q) => [q.id, q]));
  const events = log.filter((e) => index.has(e.id));
  const missed = missedItems(events, notes, today);
  function enqueue(slot: ReviewSlot) {
    if (reserved.has(slot.href)) return;
    reserved.add(slot.href);
    queue.push(slot);
  }
  function addDrill(id: string) {
    const q = index.get(id);
    if (q)
      enqueue({
        name: "Retry · " + q.skill,
        href: "/study/sets?question=" + encodeURIComponent(id),
        subject: q.subject,
      });
  }
  const latest = new Map(events.map((e) => [e.id, e]));
  for (const e of missed) if (e.dueNow && !latest.get(e.id)?.correct) addDrill(e.id);
  for (const d of days) {
    if (d.key >= today || d.key < plusDays(today, -7)) continue;
    const task = d.tasks[0];
    const id = taskId(d.key, task);
    if (!plan.done.includes(id)) {
      const pending = previous[id] ?? task;
      enqueue({
        name: "Catch up · " + pending.name.replace(/^Catch up · /, ""),
        href: pending.href,
        subject: pending.subject,
      });
    }
  }
  const retryable = new Set(missed.filter((e) => e.dueNow).map((e) => e.id));
  for (const row of summarize(pool, events))
    if (row.right < row.total && retryable.has(row.id)) addDrill(row.id);
  for (const d of days) {
    if (d.key < today || d.key >= horizon) continue;
    const slot =
      d.tasks.find((t) => t.subject === "Review" && !plan.done.includes(taskId(d.key, t))) ?? d.tasks[0];
    const id = taskId(d.key, slot);
    if (!plan.done.includes(id) && queue.length) slots[id] = queue.shift()!;
  }
  return slots;
}
