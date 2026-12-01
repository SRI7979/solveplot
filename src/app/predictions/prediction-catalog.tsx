"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { MODULE_MINUTES, PREDICTION_FORMS, type PredictionForm, type PredictionSummary } from "@/lib/predictions";
import BankDiagram from "../question-bank/bank-diagram";
import DifficultyMeter from "../question-bank/difficulty-meter";
import tile from "@/components/difficulty-tile.module.css";
import styles from "./predictions.module.css";

export default function PredictionCatalog({ questions, counts }: { questions: PredictionSummary[]; counts: Record<PredictionForm, number> }) {
  const [level, setLevel] = useState("All");
  const filtered = questions.filter(q => level === "All" || q.difficulty === level);
  return <div className={styles.page}>
    <header className={styles.heading}>
      <p className={styles.date}><CalendarDays size={16} aria-hidden="true" /> December 5, 2026 · SAT Math</p>
      <h1>December predictions</h1>
      <p>{questions.length} original SolvePlot questions based on published December forecasts. Practice one skill at a time or try a timed math module.</p>
    </header>
    <section aria-labelledby="timed-heading"><h2 id="timed-heading">Timed practice tests</h2>
      <div className={styles.forms}>{(["mixed", "advanced"] as const).map(form =>
        <Link key={form} href={"/predictions?test=" + form} className={styles.formTile} data-form={form} prefetch={false}>
          <BankDiagram domain={form === "mixed" ? "Algebra" : "Advanced Math"} skill={form === "mixed" ? "linear-systems" : "nonlinear-functions"} className={styles.diagram} />
          <div className={styles.formCopy}><span className={styles.time}><Clock3 size={14} />{MODULE_MINUTES} min · {counts[form]} questions</span>
            <h3>{PREDICTION_FORMS[form].title}</h3><p>{PREDICTION_FORMS[form].description}</p>
            <span className={styles.actionText}>Open test <ArrowRight size={15} /></span>
          </div>
        </Link>)}</div>
    </section>
    <section aria-labelledby="questions-heading">
      <div className={styles.libraryHeader}><div><h2 id="questions-heading">Practice questions</h2><p role="status">{filtered.length} questions</p></div>
        <div className={styles.filters} aria-label="Filter by difficulty" role="group">{["All", "Easy", "Medium", "Hard"].map(l =>
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}</div>
      </div>
      <div className={styles.tiles}>{filtered.map(q => <Link key={q.id} className={styles.tile + " " + tile.tile} data-difficulty={q.difficulty} href={"/predictions?question=" + q.id} prefetch={false}>
        <span className={styles.tileMeta}>{q.topic}<ArrowRight size={15} aria-hidden="true" /></span><h3>{q.title}</h3>
        <DifficultyMeter difficulty={q.difficulty} />
      </Link>)}</div>
    </section>
    <details className={styles.sources}><summary>How we chose these questions</summary>
      <p>SolvePlot wrote these questions around skills highlighted for December. Each worked answer links to its topic source. The forecasts guide practice and cannot establish which questions will appear on test day.</p>
      <ul>
        <li>Systems, transformations, vertices, units, and exponential change. <a href="https://www.strategictestprep.com/post/december-sat-predictions-2026-10-question-types-to-review-before-test-day">Strategic Test Prep’s December forecast</a></li>
        <li>Linear models, equations, and polynomial structure. <a href="https://thetestadvantage.com/blog/december-2026-sat-math-prediction">The Test Advantage’s math forecast</a></li>
        <li>Advanced examples including factor recognition. <a href="https://regressify.lol/question-bank/?question=HB2-ADV-164">Regressify’s December selection</a></li>
        <li>Coverage of data analysis and geometry. <a href="https://prepgenix.com/blog/december-2026-sat-predictions/">PrepGenix’s December review</a></li>
        <li>Each fixed test uses the timing and length of one SAT Math module. <a href="https://satsuite.collegeboard.org/sat/whats-on-the-test/structure">College Board’s test structure</a></li>
      </ul>
    </details>
  </div>;
}
