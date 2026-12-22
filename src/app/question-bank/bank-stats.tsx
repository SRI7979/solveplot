"use client";

import { Check, Clock3, X } from "lucide-react";
import CardArt from "@/components/study/card-art";
import { getBankMetrics, type BankAttempt, type QuestionBankProgress } from "@/lib/question-bank-progress";
import styles from "./bank-analytics.module.css";

export default function BankStats({ metrics, compact = false }: { metrics: ReturnType<typeof getBankMetrics>; compact?: boolean }) {
  return <div className={styles.summary}>
    <section className={styles.stats} aria-label="Your question bank statistics">
      <div className={styles.stat}><span>Questions attempted</span><strong>{metrics.attempted}</strong><small>Unique questions checked</small><CardArt motif="attempts" className={styles.statIcon} /></div>
      <div className={styles.stat}><span>First-try accuracy</span><strong>{metrics.accuracy === null ? "Not yet" : `${Math.round(metrics.accuracy)}%`}</strong><small>Before viewing a solution</small><CardArt motif="accuracy" className={styles.statIcon} /></div>
      <div className={styles.stat}><span>Marked for review</span><strong>{metrics.reviewCount}</strong><small>Questions to revisit</small><CardArt motif="review" className={styles.statIcon} /></div>
      <div className={styles.stat}><span>Study streak</span><strong>{metrics.streak}<em> {metrics.streak === 1 ? "day" : "days"}</em></strong><small>Days with a checked answer</small><CardArt motif="streak" className={styles.statIcon} /></div>
    </section>
    {!compact && <p className={styles.time}><Clock3 size={16} aria-hidden="true" /><strong>{Math.floor(metrics.timeMs / 60000)} minutes</strong> of active practice</p>}
  </div>;
}

export function BankActivity({ progress, extra = [] }: { progress: QuestionBankProgress; extra?: { at: string; correct: boolean }[] }) {
  const first = new Map<string, BankAttempt>();
  for (const attempt of Object.values(progress.attempts)) {
    if (!attempt.firstCheck) continue;
    const earlier = first.get(attempt.questionId);
    if (!earlier?.firstCheck || attempt.firstCheck.at < earlier.firstCheck.at) first.set(attempt.questionId, attempt);
  }
  const today = new Date().toISOString().slice(0, 10);
  const answers = [...[...first.values()].map(a => a.firstCheck!), ...extra];
  const newestDay = answers.map(a => a.at.slice(0, 10)).sort().at(-1);
  const end = new Date(`${today > (newestDay ?? "") ? today : newestDay}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(end); date.setUTCDate(date.getUTCDate() - 6 + i);
    const day = date.toISOString().slice(0, 10);
    const checks = answers.filter(a => a.at.startsWith(day));
    return { day, correct: checks.filter(a => a.correct).length, wrong: checks.filter(a => !a.correct).length };
  });
  const totalCorrect = days.reduce((total, day) => total + day.correct, 0);
  const totalWrong = days.reduce((total, day) => total + day.wrong, 0);
  const peak = Math.max(4, ...days.map(day => day.correct + day.wrong));
  const ceiling = Math.ceil(peak / 4) * 4;
  const ticks = Array.from({ length: 5 }, (_, i) => ceiling - i * ceiling / 4);
  return <section className={styles.activitySection} aria-labelledby="bank-activity-heading">
    <header className={styles.activityHeader}>
      <div><h2 id="bank-activity-heading">Activity trend</h2><p>First answers checked in the last 7 days</p></div>
      <span className={styles.period}>Daily · UTC</span>
    </header>
    <div className={styles.legend}>
      <span><Check className={styles.correctIcon} size={19} aria-hidden="true" /><strong>{totalCorrect}</strong> Correct</span>
      <span><X className={styles.wrongIcon} size={19} aria-hidden="true" /><strong>{totalWrong}</strong> Incorrect</span>
    </div>
    <div className={styles.chart} role="img" aria-label={days.map(d => `${d.day}: ${d.correct} correct and ${d.wrong} incorrect first checks`).join("; ")}>
      <div className={styles.chartTicks} aria-hidden="true">{ticks.map(tick => <span key={tick}>{tick}</span>)}</div>
      <div className={styles.plot} aria-hidden="true">
        <div className={styles.grid}>{ticks.map(tick => <span key={tick} />)}</div>
        <div className={styles.columns}>{days.map(({ day, correct, wrong }) => <div className={styles.column} key={day}>
          <div className={styles.bar} style={{ height: `${(correct + wrong) / ceiling * 100}%` }} title={`${correct} correct, ${wrong} incorrect`}>
            {wrong > 0 && <span className={styles.wrongBar} style={{ flex: wrong }} />}
            {correct > 0 && <span className={styles.correctBar} style={{ flex: correct }} />}
          </div>
          <span className={styles.day}>{new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</span>
        </div>)}</div>
        {totalCorrect + totalWrong === 0 && <span className={styles.chartEmpty}>Your practice will appear here</span>}
      </div>
    </div>
    <p className={styles.chartNote}>Each question is counted once, including answers checked after viewing a solution. First-try accuracy above only credits answers checked without a solution.</p>
  </section>;
}
