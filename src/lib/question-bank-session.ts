import type { QuestionBankProgress } from "./question-bank-progress";
import { BANK_QUESTION_IDS } from "./question-bank-types";

/** Only question order and attempt references live here. Answers remain in the progress store. */
export type BankPracticeSession = {
  ids: string[];
  index: number;
  attempts: Record<string, string>;
  stopwatchEnabled: boolean;
};

import { pushStudy } from "./study-sync";
export type BankSessionStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const MAX_SESSION_BYTES = 128 * 1024;
const MAX_SESSION_QUESTIONS = 1000;

function object(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function safeQuestionId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) &&
    !["__proto__", "constructor", "prototype"].includes(value);
}

function safeAttemptId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9-]{8,80}$/.test(value) &&
    !["constructor", "prototype"].includes(value);
}

export function bankSessionKey(scope: string): string {
  if (!/^(guest|user:[a-zA-Z0-9-]{1,80})$/.test(scope)) throw new Error("Invalid question bank session scope");
  return `solveplot-question-bank-session-v1:${scope}`;
}

/** Reconcile a saved set with today's catalog without storing any question or answer content. */
export function normalizeBankSession(
  value: unknown,
  catalogIds: readonly string[] = BANK_QUESTION_IDS,
): BankPracticeSession | null {
  if (!object(value) || !Array.isArray(value.ids) || value.ids.length > MAX_SESSION_QUESTIONS) return null;
  const allowed = new Set(catalogIds.filter(safeQuestionId));
  const ids = [...new Set(value.ids.filter((id): id is string => safeQuestionId(id) && allowed.has(id)))];
  if (!ids.length) return null;

  const originalIndex = typeof value.index === "number" && Number.isSafeInteger(value.index)
    ? Math.max(0, Math.min(value.index, value.ids.length - 1)) : 0;
  // If the current question was retired, resume at the next remaining question, or the last one.
  const currentId = value.ids.slice(originalIndex).find(id => typeof id === "string" && ids.includes(id));
  const index = currentId === undefined ? ids.length - 1 : ids.indexOf(currentId);
  const attempts: Record<string, string> = {};
  if (object(value.attempts)) {
    for (const id of ids) {
      if (Object.hasOwn(value.attempts, id) && safeAttemptId(value.attempts[id])) attempts[id] = value.attempts[id];
    }
  }
  return { ids, index, attempts, stopwatchEnabled: value.stopwatchEnabled === true };
}

function browserStorage(): BankSessionStorage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; }
  catch { return null; }
}

/** Call after hydration. Loading only offers a resume set; it must not open practice automatically. */
export function loadBankSession(
  scope: string,
  catalogIds: readonly string[] = BANK_QUESTION_IDS,
  storage: BankSessionStorage | null = browserStorage(),
): BankPracticeSession | null {
  try {
    const raw = storage?.getItem(bankSessionKey(scope));
    if (!raw || raw.length > MAX_SESSION_BYTES) return null;
    const stored: unknown = JSON.parse(raw);
    if (!object(stored) || stored.version !== 1) return null;
    return normalizeBankSession(stored.session, catalogIds);
  } catch { return null; }
}

/** Returns false when storage is unavailable; practice can continue in memory. Pass null to clear. */
export function saveBankSession(
  scope: string,
  value: unknown,
  catalogIds: readonly string[] = BANK_QUESTION_IDS,
  storage: BankSessionStorage | null = browserStorage(),
): boolean {
  try {
    const key = bankSessionKey(scope);
    if (!storage) return false;
    if (value === null) { storage.removeItem(key); if (scope.startsWith("user:")) void pushStudy(scope.slice(5), key); return true; }
    const session = normalizeBankSession(value, catalogIds);
    if (!session) return false;
    const raw = JSON.stringify({ version: 1, session });
    if (raw.length > MAX_SESSION_BYTES) return false;
    storage.setItem(key, raw);
    if (scope.startsWith("user:")) void pushStudy(scope.slice(5), key);
    return true;
  } catch { return false; }
}

/** Catalog history uses recorded checks, rather than the latest correct/incorrect badge. */
export function bankRecordedCheckHistory(progress: QuestionBankProgress, questionId: string) {
  let answered = false;
  let previouslyIncorrect = false;
  for (const attempt of Object.values(progress.attempts)) {
    if (attempt.questionId !== questionId) continue;
    for (const check of [attempt.firstCheck, attempt.lastCheck]) {
      if (!check) continue;
      answered = true;
      if (!check.correct) previouslyIncorrect = true;
    }
  }
  return { answered, previouslyIncorrect };
}
