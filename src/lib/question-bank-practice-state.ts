import type { BankAttempt } from "./question-bank-progress";

/** The navigator describes this attempt, rather than an earlier successful visit. */
export function bankPracticeStatus(attempt?: Pick<BankAttempt, "answer" | "lastCheck">, edited = false): "new" | "answered" | "correct" | "incorrect" {
  if (!attempt?.answer.trim()) return "new";
  if (edited || !attempt.lastCheck || attempt.lastCheck.answer !== attempt.answer) return "answered";
  return attempt.lastCheck.correct ? "correct" : "incorrect";
}

/** Ignore stale or malformed choice-elimination state. It is local practice UI only. */
export function readEliminatedChoices(raw: string | null, choices: readonly string[] = []): string[] {
  if (!raw || raw.length > 5000) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((item): item is string => typeof item === "string" && choices.includes(item)))];
  } catch { return []; }
}
