import { MODULE_MINUTES } from "./predictions";

export type ModuleAttempt = {
  deadline: number;
  index: number;
  answers: Record<string, string>;
  finished: boolean;
};

export function startModule(now: number): ModuleAttempt {
  return { deadline: now + MODULE_MINUTES * 60_000, index: 0, answers: {}, finished: false };
}

export function settleModule(attempt: ModuleAttempt, now: number): ModuleAttempt {
  return !attempt.finished && now >= attempt.deadline ? { ...attempt, finished: true } : attempt;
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
    return settleModule({ deadline: data.deadline, index: data.index, finished: data.finished, answers }, now);
  } catch { return null; }
}
