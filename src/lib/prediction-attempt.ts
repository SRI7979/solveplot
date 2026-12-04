import { MODULE_MINUTES, type PredictionForm } from "./predictions";

export type ModuleAttempt = {
  deadline: number;
  index: number;
  answers: Record<string, string>;
  /** Question ids flagged for review, in the order they were flagged. */
  marked: string[];
  finished: boolean;
  /** When the module ended, by submitting or by the timer. Attempts saved earlier have none. */
  finishedAt?: number;
};

/** One key per student and test, so each tab restores its own timer and answers. */
export function moduleKey(scope: string, form: PredictionForm): string {
  return "solveplot:dec-2026:v1:" + scope + ":" + form;
}

export function startModule(now: number): ModuleAttempt {
  return { deadline: now + MODULE_MINUTES * 60_000, index: 0, answers: {}, marked: [], finished: false };
}

export function settleModule(attempt: ModuleAttempt, now: number): ModuleAttempt {
  return !attempt.finished && now >= attempt.deadline ? { ...attempt, finished: true, finishedAt: attempt.deadline } : attempt;
}

/** Ends the module now, so the time used is recorded. */
export function submitModule(attempt: ModuleAttempt, now: number): ModuleAttempt {
  return attempt.finished ? attempt : { ...attempt, finished: true, finishedAt: Math.min(now, attempt.deadline) };
}

export function toggleMarked(attempt: ModuleAttempt, id: string): ModuleAttempt {
  const marked = attempt.marked.includes(id) ? attempt.marked.filter(item => item !== id) : [...attempt.marked, id];
  return { ...attempt, marked };
}

export function restoreModule(raw: string | null, ids: string[], now: number): ModuleAttempt | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || !Number.isSafeInteger(data.deadline) || data.deadline <= 0 ||
      !Number.isInteger(data.index) || data.index < 0 || data.index >= ids.length ||
      typeof data.finished !== "boolean" || !data.answers || typeof data.answers !== "object" || Array.isArray(data.answers)) return null;
    const answers: Record<string, string> = {};
    for (const id of ids) {
      const value = data.answers[id];
      if (typeof value === "string") answers[id] = value.slice(0, 200);
    }
    // Attempts saved before review marks existed have no list; treat them as unmarked.
    const flagged: unknown[] = Array.isArray(data.marked) ? data.marked : [];
    const marked = ids.filter(id => flagged.includes(id));
    const finishedAt = Number.isSafeInteger(data.finishedAt) && data.finishedAt > 0 ? data.finishedAt : undefined;
    return settleModule({ deadline: data.deadline, index: data.index, finished: data.finished, answers, marked, ...(finishedAt === undefined ? {} : { finishedAt }) }, now);
  } catch { return null; }
}

export type ModuleSnapshot =
  | { phase: "new" }
  | { phase: "live"; answered: number; secondsLeft: number }
  | { phase: "finished"; answered: number };

/** What the catalog shows on a test card: not started, in progress, or ready to review. */
export function snapshotModule(raw: string | null, ids: string[], now: number): ModuleSnapshot {
  const attempt = restoreModule(raw, ids, now);
  if (!attempt) return { phase: "new" };
  const answered = ids.filter(id => attempt.answers[id]?.trim()).length;
  return attempt.finished
    ? { phase: "finished", answered }
    : { phase: "live", answered, secondsLeft: Math.max(0, Math.ceil((attempt.deadline - now) / 1000)) };
}
