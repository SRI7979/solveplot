"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Calculator, Check, Clock3 } from "lucide-react";
import MathText from "@/components/math-text";
import { gradeBankAnswer } from "@/lib/question-bank-answer";
import { MODULE_MINUTES, PREDICTION_FORMS, type PredictionForm, type PredictionQuestion } from "@/lib/predictions";
import { restoreModule, settleModule, startModule, type ModuleAttempt } from "@/lib/prediction-attempt";
import DifficultyMeter from "../question-bank/difficulty-meter";
import styles from "./predictions.module.css";

const CalculatorView = dynamic(() => import("@/components/desmos-calculator"), { ssr: false });
const blankRows: [] = [];
function ScratchCalculator({ stateKey }: { stateKey: string }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.scratch}>
    <button type="button" className={styles.secondary} aria-expanded={open} onClick={() => setOpen(!open)}><Calculator size={16} />{open ? "Hide calculator" : "Open calculator"}</button>
    {open && !process.env.NEXT_PUBLIC_DESMOS_API_KEY && <p><a href="https://www.desmos.com/testing/collegeboard/graphing" target="_blank" rel="noreferrer">Open the SAT graphing calculator in a new tab</a></p>}
    {open && process.env.NEXT_PUBLIC_DESMOS_API_KEY && <div className={styles.calc}><CalculatorView expressions={blankRows} bounds={null} revision={0} initialExpressionsOpen bare stateKey={stateKey} /></div>}
  </div>;
}

function AnswerField({ question, value, onChange, disabled = false }: {
  question: PredictionQuestion; value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  if (!question.choices) return <label className={styles.numeric}>Your answer
    <input type="text" autoComplete="off" placeholder="Number or fraction" maxLength={200} value={value} disabled={disabled} onChange={e => onChange(e.target.value)} />
  </label>;
  return <fieldset className={styles.choices} disabled={disabled}><legend>Choose one answer</legend>
    {question.choices.map((choice, i) => <label key={choice} data-picked={value === choice}>
      <input type="radio" name={question.id} value={choice} checked={value === choice} onChange={() => onChange(choice)} />
      <span aria-hidden="true" className={styles.letter}>{String.fromCharCode(65 + i)}</span>
      <MathText>{choice}</MathText>
    </label>)}</fieldset>;
}

function WorkedAnswer({ question, answer }: { question: PredictionQuestion; answer: string }) {
  const right = gradeBankAnswer(question, answer);
  return <div className={styles.worked}>
    <strong>{right ? "Correct" : answer.trim() ? "Incorrect" : "Unanswered"}</strong>
    {!right && answer.trim() && <p>Your answer · <MathText>{answer}</MathText></p>}
    <p>Correct answer · <b><MathText>{question.answer}</MathText></b></p>
    <p><MathText>{question.solution}</MathText></p>
    <a href={question.source.url} target="_blank" rel="noreferrer">Topic source · {question.source.title}</a>
  </div>;
}

function CatalogLink() {
  return <Link className={styles.back} href="/predictions"><ArrowLeft size={16} /> December predictions</Link>;
}

export function PredictionPractice({ scope, question, nextId }: { scope: string; question: PredictionQuestion; nextId?: string }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  return <article className={styles.reader}><CatalogLink />
    <header className={styles.heading}><p className={styles.date}>{question.topic} <DifficultyMeter difficulty={question.difficulty} /></p><h1>{question.title}</h1></header>
    <div className={styles.paper}><p className={styles.stem}><MathText>{question.prompt}</MathText></p>
      <AnswerField question={question} value={value} onChange={setValue} disabled={checked} />
      <ScratchCalculator stateKey={"prediction:" + scope + ":" + question.id} />
      {checked ? <><WorkedAnswer question={question} answer={value} /><div className={styles.actions}>
        <button className={styles.secondary} onClick={() => { setChecked(false); setValue(""); }}>Try again</button>
        <Link className={styles.primary} href={nextId ? "/predictions?question=" + nextId : "/predictions"}>{nextId ? "Next question" : "Back to predictions"} <ArrowRight size={16} /></Link>
      </div></> : <div className={styles.actions}><button className={styles.primary} disabled={!value.trim()} onClick={() => setChecked(true)}>Check answer <Check size={16} /></button></div>}
    </div>
  </article>;
}

type TestProps = { scope: string; form: PredictionForm; questions: PredictionQuestion[] };
const subscribeMount = () => () => {};
export function PredictionTest(props: TestProps) {
  const mounted = useSyncExternalStore(subscribeMount, () => true, () => false);
  return mounted ? <ModulePlayer {...props} /> : <div className={styles.reader} role="status">Loading test…</div>;
}

function ModulePlayer({ scope, form, questions }: TestProps) {
  const key = "solveplot:dec-2026:v1:" + scope + ":" + form;
  const [attempt, setAttempt] = useState<ModuleAttempt | null>(() => {
    try { return restoreModule(sessionStorage.getItem(key), questions.map(q => q.id), Date.now()); }
    catch { return null; }
  });
  const current = useRef(attempt);
  const [now, setNow] = useState(Date.now);
  const [confirm, setConfirm] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const save = useCallback((next: ModuleAttempt) => {
    current.current = next;
    setAttempt(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); }
    catch { setStorageFailed(true); }
  }, [key]);
  const liveDeadline = attempt && !attempt.finished ? attempt.deadline : null;
  useEffect(() => {
    if (!liveDeadline) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (current.current && !current.current.finished && time >= current.current.deadline) save(settleModule(current.current, time));
    };
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); window.removeEventListener("pageshow", tick); };
  }, [liveDeadline, save]);

  function edit(update: Partial<ModuleAttempt>) {
    const existing = current.current;
    if (!existing || existing.finished) return;
    const settled = settleModule(existing, Date.now());
    save(settled.finished ? settled : { ...settled, ...update });
  }
  function begin() {
    const time = Date.now();
    setNow(time); setConfirm(false); save(startModule(time));
  }
  function jump(index: number) {
    edit({ index }); setConfirm(false);
    requestAnimationFrame(() => questionTitle.current?.focus());
  }
  const title = PREDICTION_FORMS[form].title;
  if (!attempt) return <div className={styles.reader}><CatalogLink />
    <header className={styles.heading}><p className={styles.date}>December SAT Math · Timed practice</p><h1>{title}</h1><p>{PREDICTION_FORMS[form].description}</p></header>
    <section className={styles.paper}><h2>{questions.length} questions · {MODULE_MINUTES} minutes</h2>
      <p>Move between questions and change your answers until time runs out. Your answers and timer survive a refresh in this tab. When you finish, you can review every solution.</p>
      <button className={styles.primary} onClick={begin}>Start timed test <ArrowRight size={16} /></button></section>
  </div>;
  const answered = questions.filter(q => attempt.answers[q.id]?.trim()).length;
  if (attempt.finished) {
    const score = questions.filter(q => gradeBankAnswer(q, attempt.answers[q.id] ?? "")).length;
    return <div className={styles.reader}><CatalogLink /><header className={styles.heading}>
      <p className={styles.date}>{title} · Results</p><h1>{score} of {questions.length} correct</h1>
      <p>{answered - score} incorrect · {questions.length - answered} unanswered</p></header>
      <section className={styles.paper}><h2>Review your answers</h2>
        {questions.map((q, i) => <details key={q.id} className={styles.review}>
          <summary>{i + 1}. {q.title}<span>{gradeBankAnswer(q, attempt.answers[q.id] ?? "") ? "Correct" : attempt.answers[q.id]?.trim() ? "Incorrect" : "Unanswered"}</span></summary>
          <p><MathText>{q.prompt}</MathText></p><WorkedAnswer question={q} answer={attempt.answers[q.id] ?? ""} />
        </details>)}
        <div className={styles.actions}><button className={styles.secondary} onClick={begin}>Retake test</button><CatalogLink /></div>
      </section></div>;
  }
  const q = questions[attempt.index];
  const left = Math.max(0, Math.ceil((attempt.deadline - now) / 1000));
  return <div className={styles.reader}><CatalogLink />
    <header className={styles.testHead}><div><p className={styles.date}>December SAT Math · Timed practice</p><h1>{title}</h1></div>
      <div className={styles.timer} role="timer" aria-label="Time remaining"><Clock3 size={17} />{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</div>
    </header>
    {storageFailed && <p role="status">This browser could not save your attempt. Keep this page open until you finish.</p>}
    <section className={styles.paper}>
      {confirm ? <><h2>Submit this test?</h2><p>You answered {answered} of {questions.length} questions. Submitting ends the timer and opens your results.</p>
        <div className={styles.actions}><button className={styles.secondary} onClick={() => setConfirm(false)}>Keep working</button><button className={styles.primary} onClick={() => edit({ finished: true })}>Submit test</button></div>
      </> : <>
        <h2 className={styles.progressHeading} ref={questionTitle} tabIndex={-1}>Question {attempt.index + 1} of {questions.length}</h2>
        <p className={styles.stem}><MathText>{q.prompt}</MathText></p>
        <AnswerField question={q} value={attempt.answers[q.id] ?? ""} onChange={value => edit({ answers: { ...current.current?.answers, [q.id]: value } })} />
        <ScratchCalculator key={q.id} stateKey={key + ":" + attempt.deadline + ":" + q.id} />
        <div className={styles.actions}><button className={styles.secondary} disabled={attempt.index === 0} onClick={() => jump(attempt.index - 1)}>Previous</button>
          {attempt.index < questions.length - 1 ? <button className={styles.primary} onClick={() => jump(attempt.index + 1)}>Next <ArrowRight size={16} /></button> :
            <button className={styles.primary} onClick={() => setConfirm(true)}>Finish test</button>}
        </div></>}
    </section>
    {!confirm && <nav className={styles.navigator} aria-label="Test questions"><div className={styles.libraryHeader}><h2>{answered} of {questions.length} answered</h2>
      <button className={styles.secondary} onClick={() => setConfirm(true)}>Finish test</button></div>
      <div>{questions.map((item, i) => <button key={item.id} aria-current={attempt.index === i ? "step" : undefined}
        aria-label={"Question " + (i + 1) + (attempt.answers[item.id]?.trim() ? ", answered" : ", unanswered")} data-answered={Boolean(attempt.answers[item.id]?.trim())} onClick={() => jump(i)}>{i + 1}{attempt.answers[item.id]?.trim() && <Check size={11} />}</button>)}</div>
    </nav>}
  </div>;
}
