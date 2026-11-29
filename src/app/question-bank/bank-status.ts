import type { QuestionBankProgress } from "@/lib/question-bank-progress";

export type BankStatus = "correct" | "incorrect";

/** Each checked question's standing: correct once any check succeeds, otherwise incorrect. */
export function bankStatuses(progress: QuestionBankProgress) {
  const statuses = new Map<string, BankStatus>();
  for (const attempt of Object.values(progress.attempts)) {
    if (!attempt.firstCheck || !attempt.lastCheck) continue;
    if (attempt.firstCheck.correct || attempt.lastCheck.correct) statuses.set(attempt.questionId, "correct");
    else if (!statuses.has(attempt.questionId)) statuses.set(attempt.questionId, "incorrect");
  }
  return statuses;
}
