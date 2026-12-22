"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ArrowRight, BookOpen, Check, Lightbulb, Repeat2 } from "lucide-react";
import MathText from "@/components/math-text";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import DesmosCalculator from "@learn/components/desmos-calculator";
import type { PracticeSource } from "@/lib/practice-types";
import { getLessonForTechnique, getLessonHref } from "@learn/lib/learn-catalog";
import { TECHNIQUES } from "@/lib/technique-vocabulary";
import styles from "./practice-workspace.module.css";

const ROWS = [
  { latex: "x_1=[1,2,3]", purpose: "Enter the inputs." },
  { latex: "y_1=[6,11,18]", purpose: "Enter the corresponding outputs." },
  { latex: "y_1\\sim ax_1^2+bx_1+c", purpose: "Fit the quadratic." },
  { latex: "f(x)=ax^2+bx+c", purpose: "Name the function." },
  { latex: "f(5)", purpose: "Evaluate at 5." },
];

export default function PracticeActions({ source, techniqueName }: { source: PracticeSource; techniqueName: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [revision, setRevision] = useState(0);
  const title = useId();
  const input = useId();
  const technique = TECHNIQUES.find(item => item.name === techniqueName);
  const lesson = source.kind === "lesson" ? null : getLessonForTechnique(technique?.id);
  const correct = answer.trim() !== "" && Number(answer) === 38;
  function open() { setAnswer(""); setChecked(false); setHint(false); setRevealed(false); dialog.current?.showModal(); }
  return <div className={styles.actions} data-tutor-ignore>
    <button ref={trigger} type="button" className="secondaryButton" onClick={open} aria-haspopup="dialog"><Repeat2 size={17} />Practice this trick<ArrowRight size={16} /></button>
    {lesson && <Link href={getLessonHref(lesson)} className={styles.lessonLink}><BookOpen size={16} /><span>Learn {lesson.title}<small>Example and interactive lesson</small></span></Link>}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={title} onClose={() => trigger.current?.focus()} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <header className={styles.toolbar}><h2 id={title}>Practice a quadratic fit</h2><span className={styles.toolbarLabel}>Sample practice</span><button type="button" className="secondaryButton" onClick={() => dialog.current?.close()}>Close</button></header>
      <CalculatorVerificationProvider><div className={styles.exercise}>
        <section className={styles.work}>
          <p className={styles.technique}><Repeat2 size={16} />Three-point regression</p>
          <div className={styles.question}><MathText>A quadratic function f has values f(1) = 6, f(2) = 11, and f(3) = 18. What is f(5)?</MathText></div>
          <form className={styles.answerForm} onSubmit={e => { e.preventDefault(); setChecked(true); }}>
            <label htmlFor={input}>Your answer</label><div className={styles.answerInput}><input id={input} value={answer} inputMode="decimal" placeholder="Enter a number" onChange={e => { setAnswer(e.target.value); setChecked(false); }} /></div>
            <div className={styles.buttonRow}><button type="submit" className="primaryButton" disabled={!answer.trim()}>Check answer<ArrowRight size={16} /></button><button type="button" className="secondaryButton" onClick={() => setHint(v => !v)}><Lightbulb size={16} />{hint ? "Hide hint" : "Hint"}</button></div>
          </form>
          {checked && <div className={styles.feedback} data-correct={correct} role="status"><strong>{correct ? <><Check size={17} />That’s right!</> : "Try once more"}</strong><p>{correct ? "The fitted function is f(x) = x² + 2x + 3. At x = 5, the output is 38." : "Fit the three points with ~, define f(x), then enter f(5)."}</p></div>}
          {hint && <div className={styles.hint}><Lightbulb size={19} /><div><h3>Keep the points in order</h3><p>Use x₁ = [1,2,3] and y₁ = [6,11,18]. Regress y₁ ~ ax₁² + bx₁ + c.</p></div></div>}
          <div className={styles.nextActions}><button type="button" className="secondaryButton" onClick={() => { setRevealed(v => !v); setRevision(v => v + 1); }}>{revealed ? "Hide solution" : "Show worked solution"}</button><Link href="/learn/regression" className="secondaryButton">Review regression<ArrowRight size={16} /></Link></div>
          {revealed && <section className={styles.solution}><h3>Worked solution</h3><p>Desmos fits a = 1, b = 2, and c = 3. Define f(x) = ax² + bx + c, then enter f(5). The result is 38.</p></section>}
        </section>
        <aside className={styles.calculator} aria-label="Practice calculator"><div className={styles.calculatorBody}><DesmosCalculator expressions={revealed ? ROWS : []} bounds={{ left: -1, right: 6, bottom: -3, top: 45 }} revision={revision} showStepTrace={false} initialExpressionsOpen /></div></aside>
      </div></CalculatorVerificationProvider>
    </dialog>
  </div>;
}
