"use client";

import Link from "next/link";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import StudyIllustration from "@/components/cloud/StudyIllustration";
import { ArrowLeft, ArrowRight, Bookmark } from "lucide-react";
import { useQuestionBankProgress, getBankMetrics } from "@/components/use-question-bank-progress";
import { useGuestAuth } from "@/components/guest-auth-provider";
import type { BankQuestionSummary } from "@/lib/question-bank-types";
import BankStats, { BankActivity } from "../bank-stats";
import styles from "../bank-analytics.module.css";

export default function Analytics({ catalog, scope }: { catalog: BankQuestionSummary[]; scope: string }) {
  const { progress, syncStatus } = useQuestionBankProgress(scope);
  const { isGuest, requireSignIn } = useGuestAuth();
  const metrics = getBankMetrics(progress);
  const attempts = Object.values(progress.attempts).filter(a => a.firstCheck).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const recent = attempts.filter((a, i) => attempts.findIndex(b => b.questionId === a.questionId) === i).slice(0, 10);
  const review = catalog.filter(q => progress.annotations[q.id]?.review);
  const warning = syncStatus === "session-only" ? "This browser cannot save progress to device storage. Keep this tab open to retain this session."
    : syncStatus === "sign-in-required" ? "Sign in again to sync your activity to your account." : null;

  return <div>
    <WorkspaceBanner tone="rose" title="Your progress"
      description={isGuest ? "Sign in to sync your practice history across devices" : "See how often you practice and which questions you got right"}
      illustration={<StudyIllustration subject="progress" />}>
      <Link href="/question-bank"><ArrowLeft size={16} />Question bank</Link>
      {isGuest && <button onClick={() => requireSignIn("bank", "/question-bank/analytics")}>Sign in <ArrowRight size={16} /></button>}
    </WorkspaceBanner>
    <div className={styles.analyticsPage}>
      <BankStats metrics={metrics} />
      {isGuest && !warning && <p className={styles.notice}>Your preview activity is saved on this device</p>}
      {warning && <p role="status" className={styles.notice}>{warning}</p>}
      <BankActivity progress={progress} />
      <section className={styles.section}>
        <h2>Recent questions</h2>
        {!recent.length ? <p>Check an answer to start tracking your practice.</p> : <ul className={styles.recent}>{recent.map(a => <li key={a.id}>
          <span>{catalog.find(q => q.id === a.questionId)?.title ?? "Practice question"}<small>{a.firstCheck!.correct ? "First check correct" : "First check incorrect"}{a.revealedAt ? " · Solution viewed" : ""}{a.elapsedMs >= 1000 ? ` · ${Math.floor(a.elapsedMs / 60000)}m ${Math.floor(a.elapsedMs / 1000) % 60}s` : ""}</small></span>
          <span>{a.lastCheck?.correct ? "Correct now" : "Keep practicing"}</span>
        </li>)}</ul>}
      </section>
      <section className={styles.section}>
        <h2>Marked for review</h2>
        {review.length ? <><ul className={styles.recent}>{review.map(q => <li key={q.id}><span>{q.title}<small>{q.difficulty}</small></span><Bookmark size={17} aria-hidden="true" /></li>)}</ul><Link href="/question-bank?review=1" className={styles.link}>Practice marked questions <ArrowRight size={16} /></Link></> : <p>Mark a question during practice to find it here later.</p>}
      </section>
      <p className={styles.notice}>First-try accuracy counts the first checked answer for each question. Viewing a solution before that check does not count as an unaided correct answer. Dates and streaks use UTC. These are practice statistics, not an SAT score prediction.</p>
    </div>
  </div>;
}
