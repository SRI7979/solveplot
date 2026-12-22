"use client";
import Link from "next/link";
import { ChartNoAxesCombined, ChevronRight, Vault } from "lucide-react";
import { getBankMetrics, useQuestionBankProgress } from "@/components/use-question-bank-progress";
import { studyStreak } from "@/lib/question-bank-progress";
import { useStudyData } from "@/components/study/use-study-data";
import StudyCard from "@/components/study/study-card";
import { englishQuestions, type ReadingProgress } from "@/content/english";
import BankStats, { BankActivity } from "./bank-stats";
import s from "@/components/study/study.module.css";
import analytics from "./bank-analytics.module.css";

export default function Subjects({ scope, mathCount }: { scope: string; mathCount: number }) {
  const { progress } = useQuestionBankProgress(scope);
  const [reading] = useStudyData<ReadingProgress>(scope, "reading", {});
  const math = getBankMetrics(progress);
  const answered = englishQuestions.filter((q) => reading[q.id]?.checked !== undefined);
  const attempted = math.attempted + answered.length;
  const correct =
    math.correct +
    answered.filter((q) => {
      const entry = reading[q.id];
      return !entry.revealed && (entry.firstCorrect ?? entry.checked === q.correct);
    }).length;
  const extra = answered.flatMap(({ id }) => {
    const entry = reading[id];
    return entry.firstAt ? [{ at: entry.firstAt, correct: !!entry.firstCorrect }] : [];
  });
  const activityDays = new Set(math.activityDays);
  for (const { id } of answered) {
    const entry = reading[id];
    if (entry.firstAt) activityDays.add(entry.firstAt.slice(0, 10));
    for (const day of entry.checkedDays ?? []) activityDays.add(day);
  }
  const metrics = {
    ...math,
    attempted,
    correct,
    accuracy: attempted ? (correct / attempted) * 100 : null,
    reviewCount: math.reviewCount + englishQuestions.filter((q) => reading[q.id]?.review).length,
    activityDays: [...activityDays].sort(),
    streak: studyStreak(activityDays),
  };
  return (
    <div className={s.page}>
      <header className={s.intro}>
        <h1 className={s.heading}>
          <Vault aria-hidden />
          Question Bank
        </h1>
        <Link className={s.pill} href="/practice-tests">
          Practice tests <ChevronRight size={16} />
        </Link>
      </header>
      <div className={s.cards}>
        <StudyCard
          scene="english"
          href="/question-bank?subject=english"
          title="Reading & Writing"
          caption={answered.length + " of " + englishQuestions.length + " solved"}
          progress={answered.length / englishQuestions.length}
          action="Open"
        />
        <StudyCard
          scene="math"
          href="/question-bank?subject=math"
          title="Math"
          caption={math.attempted + " of " + mathCount + " solved"}
          progress={mathCount ? math.attempted / mathCount : 0}
          action="Open"
        />
      </div>
      <section className={analytics.dashboard}>
        <div className={s.intro}>
          <h2 className={s.heading}>
            <ChartNoAxesCombined aria-hidden />
            Question Analytics
          </h2>
          <Link href="/question-bank/analytics" className={s.pill}>
            Math analytics <ChevronRight size={16} />
          </Link>
        </div>
        <BankStats metrics={metrics} compact />
        <BankActivity progress={progress} extra={extra} />
      </section>
    </div>
  );
}
