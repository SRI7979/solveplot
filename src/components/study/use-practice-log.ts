"use client";
import { useStudyData } from "./use-study-data";
import { useQuestionBankProgress } from "@/components/use-question-bank-progress";
import { englishQuestions, type ReadingProgress } from "@/content/english";
import type { Result } from "@/lib/study-tools";

// The bank keeps first/last attempts. Don't count the same check twice.
export function usePracticeLog(scope: string, extra: Result[]) {
  const { progress } = useQuestionBankProgress(scope);
  const [reading] = useStudyData<ReadingProgress>(scope, "reading", {});
  const log = [...extra];
  for (const a of Object.values(progress.attempts)) {
    for (const check of [a.firstCheck, a.lastCheck?.at !== a.firstCheck?.at ? a.lastCheck : null]) {
      if (check)
        log.push({
          id: a.questionId,
          correct: check.correct,
          at: check.at,
          given: check.answer,
          mode: "Math bank",
        });
    }
  }
  for (const q of englishQuestions) {
    const entry = reading[q.id];
    if (!entry?.firstAt || entry.checked === undefined) continue;
    if (!entry.checks?.some((c) => c.at === entry.firstAt)) {
      const correct = entry.firstCorrect ?? entry.checked === q.correct;
      log.push({
        id: q.id,
        correct,
        at: entry.firstAt,
        mode: "English bank",
        given:
          !entry.checks && correct === (entry.checked === q.correct) ? q.choices[entry.checked] : undefined,
      });
    }
    for (const check of entry.checks ?? []) {
      log.push({
        id: q.id,
        at: check.at,
        correct: check.choice === q.correct,
        given: q.choices[check.choice],
        mode: "English bank",
      });
    }
  }
  return log.sort((a, b) => a.at.localeCompare(b.at));
}
