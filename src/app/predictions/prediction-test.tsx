"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, BookOpenCheck, Bookmark, Calculator, Check, ChevronDown, ChevronUp, Clock3, Flag, RotateCcw, X } from "lucide-react";
import MathText from "@/components/math-text";
import { gradeBankAnswer } from "@/lib/question-bank-answer";
import { MODULE_MINUTES, PREDICTION_FORMS, type PredictionForm, type PredictionQuestion } from "@/lib/predictions";
import { moduleKey, restoreModule, settleModule, startModule, toggleMarked, type ModuleAttempt } from "@/lib/prediction-attempt";
import type { BankDifficulty } from "@/lib/question-bank-types";
import BankDiagram from "../question-bank/bank-diagram";
import bank from "../question-bank/bank-exercise.module.css";
import DifficultyMix from "./difficulty-mix";
import { AnswerChoices, CrossOutToggle, ExamFrame, ExamModal, NumericAnswer, QuestionNavigator, WorkedSolution } from "./prediction-exam";
import exam from "./prediction-exam.module.css";
import styles from "./prediction-test.module.css";

type TestProps = { scope: string; form: PredictionForm; questions: PredictionQuestion[] };
type Status = "correct" | "incorrect" | "unanswered";

const STATUS_LABEL: Record<Status, string> = { correct: "Correct", incorrect: "Incorrect", unanswered: "Unanswered" };
const subscribeMount = () => () => {};
const clock = (seconds: number) => Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

function mixOf(questions: PredictionQuestion[]) {
  const mix: Record<BankDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
  for (const question of questions) mix[question.difficulty] += 1;
  return mix;
}

function BackLink() {
  return <Link className={styles.back} href="/predictions" prefetch={false}><ArrowLeft size={16} aria-hidden="true" /> December predictions</Link>;
}

export default function PredictionTest(props: TestProps) {
  // The attempt lives in this tab's sessionStorage, so nothing renders until the client has it.
  const mounted = useSyncExternalStore(subscribeMount, () => true, () => false);
  return mounted ? <ModulePlayer {...props} /> : <div className={styles.page} role="status">Loading test…</div>;
}

function ModulePlayer({ scope, form, questions }: TestProps) {
  const key = moduleKey(scope, form);
  const ids = questions.map(question => question.id);
  const [attempt, setAttempt] = useState<ModuleAttempt | null>(() => {
    try { return restoreModule(sessionStorage.getItem(key), ids, Date.now()); }
    catch { return null; }
  });
  const current = useRef(attempt);
  const [now, setNow] = useState(Date.now);
  const [modal, setModal] = useState<"leave" | "submit" | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [crossOut, setCrossOut] = useState(false);
  const [eliminated, setEliminated] = useState<Record<string, string[]>>({});
  const [storageFailed, setStorageFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const navId = useId();
  const inputId = useId();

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

  /** Apply a change unless time has already run out, in which case the settled result stands. */
  function update(change: (settled: ModuleAttempt) => ModuleAttempt) {
    const existing = current.current;
    if (!existing || existing.finished) return;
    const settled = settleModule(existing, Date.now());
    save(settled.finished ? settled : change(settled));
  }
  function begin() {
    const time = Date.now();
    setNow(time); setModal(null); setNavOpen(false); setEliminated({}); save(startModule(time));
  }
  function jump(index: number) {
    update(settled => ({ ...settled, index }));
    setModal(null); setNavOpen(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  const title = PREDICTION_FORMS[form].title;
  if (!attempt) return <TestIntro form={form} title={title} questions={questions} onStart={begin} />;
  if (attempt.finished) return <TestResults form={form} title={title} questions={questions} attempt={attempt} onRetake={begin} />;

  const q = questions[attempt.index];
  const left = Math.max(0, Math.ceil((attempt.deadline - now) / 1000));
  const urgency = left <= 60 ? "urgent" : left <= 300 ? "warn" : undefined;
  const answerOf = (id: string) => attempt.answers[id] ?? "";
  const unanswered = questions.map((item, index) => ({ item, index })).filter(({ item }) => !answerOf(item.id).trim());
  const answered = questions.length - unanswered.length;
  const marked = attempt.marked.includes(q.id);
  const last = attempt.index === questions.length - 1;
  const out = eliminated[q.id] ?? [];
  const setAnswer = (value: string) => update(settled => ({ ...settled, answers: { ...settled.answers, [q.id]: value } }));
  function closeNavigator(returnFocus: boolean) { setNavOpen(false); if (returnFocus) navTrigger.current?.focus(); }

  return <ExamFrame heading={`Question ${attempt.index + 1} of ${questions.length}`} headingRef={heading} title={title} calculatorKey={key + ":" + attempt.deadline}
    exit={<button type="button" className={bank.exitButton} aria-label="Leave test" onClick={() => setModal("leave")}><ArrowLeft size={19} /></button>}
    onEscape={() => setModal("leave")}
    center={<strong className={exam.clock} role="timer" aria-label="Time remaining" data-urgency={urgency}><Clock3 size={21} strokeWidth={1.7} />{clock(left)}</strong>}
    directions={<><p>You have {MODULE_MINUTES} minutes for {questions.length} questions. Move between questions, change your answers and flag questions for review until the timer ends.</p>
      <p>Open the calculator whenever you need it. When time runs out, or when you submit, you will see your results and every worked solution.</p></>}
    overlays={<>
      {modal === "leave" && <ExamModal title="Leave this test?" onClose={() => setModal(null)}>
        <p>Your timer keeps running while you are away, and your answers stay saved in this tab. Open this test from December predictions to pick up where you left off.</p>
        <div className={exam.modalActions}>
          <button type="button" className={bank.quietButton} onClick={() => setModal(null)}>Keep working</button>
          <Link className={bank.primary} href="/predictions" prefetch={false}>Leave test</Link>
        </div>
      </ExamModal>}
      {modal === "submit" && <ExamModal title="Submit this test?" onClose={() => setModal(null)}>
        <ul className={exam.facts}>
          <li>Answered<b>{answered} of {questions.length}</b></li>
          <li>Unanswered<b>{unanswered.length}</b></li>
          <li>Flagged for review<b>{attempt.marked.length}</b></li>
        </ul>
        {unanswered.length > 0 && <div className={styles.skipped}><span>Go back to</span>{unanswered.map(({ index }) =>
          <button type="button" key={index} onClick={() => jump(index)} aria-label={`Question ${index + 1}, unanswered`}>{index + 1}</button>)}</div>}
        <p>Submitting ends the timer and opens your results.</p>
        <div className={exam.modalActions}>
          <button type="button" className={bank.quietButton} onClick={() => setModal(null)}>Keep working</button>
          <button type="button" className={bank.primary} onClick={() => update(settled => ({ ...settled, finished: true }))}>Submit test</button>
        </div>
      </ExamModal>}
    </>}
    footer={<>
      <div className={bank.footerNavigation}>
        <button type="button" className={bank.stepButton} disabled={attempt.index === 0} aria-label="Previous question" onClick={() => jump(attempt.index - 1)}><ArrowLeft size={17} /><span>Previous</span></button>
        <button ref={navTrigger} type="button" className={bank.navigatorButton} aria-expanded={navOpen} aria-controls={navOpen ? navId : undefined} onClick={() => setNavOpen(open => !open)}>
          <span><span className={bank.navLabel}>Question </span>{attempt.index + 1} of {questions.length}</span><ChevronUp size={16} className={bank.navChevron} aria-hidden="true" />
        </button>
      </div>
      <div className={bank.helpers}><span className={exam.progressNote} aria-live="polite">{answered} of {questions.length} answered</span></div>
      <div className={bank.footerActions}>
        {storageFailed && <span className={exam.progressNote} role="status">Not saved. Keep this tab open.</span>}
        {last
          ? <button type="button" className={bank.primary} onClick={() => setModal("submit")}>Review and submit</button>
          : <button type="button" className={bank.primary} onClick={() => jump(attempt.index + 1)}>Next<ArrowRight size={17} /></button>}
      </div>
      {navOpen && <QuestionNavigator id={navId} title="Questions in this test" legend triggerRef={navTrigger} onClose={closeNavigator}
        items={questions.map((item, index) => {
          const done = Boolean(answerOf(item.id).trim());
          const isMarked = attempt.marked.includes(item.id);
          const label = [`Question ${index + 1}`, index === attempt.index && "current", done ? "answered" : "unanswered", isMarked && "flagged for review"].filter(Boolean).join(", ");
          return { id: item.id, label, status: done ? "answered" : "new", current: index === attempt.index, marked: isMarked };
        })}
        onPick={index => { closeNavigator(false); if (index !== attempt.index) jump(index); }} />}
    </>}>
    <article className={bank.question}>
      <div className={bank.questionTop}>
        <span className={bank.questionNumber}>{attempt.index + 1}</span>
        <button type="button" className={bank.reviewButton} aria-pressed={marked} onClick={() => update(settled => toggleMarked(settled, q.id))}>
          <Bookmark size={17} fill={marked ? "currentColor" : "none"} />{marked ? "Flagged for review" : "Flag for review"}</button>
        {q.choices && <span className={bank.difficulty}><CrossOutToggle pressed={crossOut} onToggle={() => setCrossOut(value => !value)} /></span>}
      </div>
      <p className={bank.prompt}><MathText>{q.prompt}</MathText></p>
      <div className={bank.answerArea}>
        {q.choices
          ? <AnswerChoices question={q} name={"answer-" + q.id} value={answerOf(q.id)} onChange={setAnswer} stateOf={() => undefined} crossOut={crossOut} eliminated={out}
            onEliminate={choice => setEliminated(map => ({ ...map, [q.id]: out.includes(choice) ? out.filter(item => item !== choice) : [...out, choice] }))} />
          : <NumericAnswer key={q.id} id={inputId} value={answerOf(q.id)} onChange={setAnswer} />}
      </div>
    </article>
  </ExamFrame>;
}

const EXPECT = [
  { icon: Clock3, title: "One timer for the whole test", text: "It keeps running if you leave this page, and your answers stay saved in this tab." },
  { icon: Flag, title: "Move freely", text: "Skip ahead, flag questions for review and change answers until time runs out." },
  { icon: Calculator, title: "Calculator included", text: "The Desmos graphing calculator is one tap away, as it is on test day." },
  { icon: BookOpenCheck, title: "Solutions at the end", text: "When you finish, every question opens with its worked solution." },
];

function TestIntro({ form, title, questions, onStart }: { form: PredictionForm; title: string; questions: PredictionQuestion[]; onStart: () => void }) {
  const tone = form === "mixed" ? "blue" : "violet";
  return <div className={styles.page}><BackLink />
    <section className={styles.intro} data-tone={tone}>
      <div className={styles.introArt}><BankDiagram domain={form === "mixed" ? "Algebra" : "Advanced Math"} skill={form === "mixed" ? "linear-systems" : "nonlinear-functions"} /></div>
      <div className={styles.introBody}>
        <h1>{title}</h1>
        <p className={styles.lede}>{PREDICTION_FORMS[form].description}</p>
        <dl className={styles.stats}>
          <div><dt>Time</dt><dd>{MODULE_MINUTES} minutes</dd></div>
          <div><dt>Questions</dt><dd>{questions.length}</dd></div>
        </dl>
        <div className={styles.mixWrap}><DifficultyMix mix={mixOf(questions)} /></div>
        <button type="button" className={styles.start} onClick={onStart}>Start timed test<ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
    <section aria-labelledby="expect-heading" className={styles.expect}>
      <h2 id="expect-heading">What to expect</h2>
      <ul>{EXPECT.map(({ icon: Icon, title: heading, text }) => <li key={heading}><span className={styles.expectIcon}><Icon size={19} aria-hidden="true" /></span><div><strong>{heading}</strong><p>{text}</p></div></li>)}</ul>
    </section>
  </div>;
}

function TestResults({ form, title, questions, attempt, onRetake }: { form: PredictionForm; title: string; questions: PredictionQuestion[]; attempt: ModuleAttempt; onRetake: () => void }) {
  const [filter, setFilter] = useState<"all" | "missed" | "marked">("all");
  const [open, setOpen] = useState<string[]>([]);
  const rows = questions.map((question, index) => {
    const answer = attempt.answers[question.id] ?? "";
    const status: Status = gradeBankAnswer(question, answer) ? "correct" : answer.trim() ? "incorrect" : "unanswered";
    return { question, index, answer, status, marked: attempt.marked.includes(question.id) };
  });
  const count = (status: Status) => rows.filter(row => row.status === status).length;
  const correct = count("correct");
  const shown = rows.filter(row => filter === "all" || (filter === "missed" ? row.status !== "correct" : row.marked));
  const counts = { all: rows.length, missed: rows.length - correct, marked: attempt.marked.length };
  const toggle = (id: string) => setOpen(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  function reveal(id: string) {
    setFilter("all");
    setOpen(list => list.includes(id) ? list : [...list, id]);
    requestAnimationFrame(() => document.getElementById("review-" + id)?.scrollIntoView({ block: "center" }));
  }
  return <div className={styles.page} data-tone={form === "mixed" ? "blue" : "violet"}><BackLink />
    <header className={styles.results}>
      <div className={styles.score}>
        <p className={styles.scoreLabel}>{title}</p>
        <h1><span className={styles.big}>{correct}</span><span className={styles.of}>of {questions.length} correct</span></h1>
        <p className={styles.pct}>{Math.round(correct / questions.length * 100)}%</p>
      </div>
      <ul className={styles.tally}>{(["correct", "incorrect", "unanswered"] as const).map(status =>
        <li key={status} data-status={status}><i aria-hidden="true" /><b>{count(status)}</b>{STATUS_LABEL[status].toLowerCase()}</li>)}
      </ul>
      <ol className={styles.strip} aria-label="Result for each question">{rows.map(row =>
        <li key={row.question.id}><button type="button" data-status={row.status} aria-label={`Question ${row.index + 1}, ${STATUS_LABEL[row.status].toLowerCase()}. Show review.`} onClick={() => reveal(row.question.id)}>{row.index + 1}</button></li>)}
      </ol>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={onRetake}><RotateCcw size={16} aria-hidden="true" />Retake test</button>
        <Link className={styles.secondary} href="/predictions" prefetch={false}>Back to predictions</Link>
      </div>
    </header>
    <section aria-labelledby="review-heading" className={styles.review}>
      <div className={styles.reviewHead}>
        <h2 id="review-heading">Review your answers</h2>
        <div className={styles.filters} role="group" aria-label="Filter the review">{(["all", "missed", "marked"] as const).map(name =>
          <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name === "all" ? "All" : name === "missed" ? "Missed" : "Flagged"}<span>{counts[name]}</span></button>)}
        </div>
      </div>
      {shown.length === 0 && <p className={styles.none} role="status">{filter === "marked" ? "You did not flag any questions." : "Nothing missed. Every question was answered correctly."}</p>}
      <ul className={styles.items}>{shown.map(({ question, index, answer, status, marked }) => {
        const expanded = open.includes(question.id);
        return <li key={question.id} id={"review-" + question.id} className={styles.item} data-status={status}>
          <button type="button" className={styles.itemHead} aria-expanded={expanded} aria-controls={"detail-" + question.id} onClick={() => toggle(question.id)}>
            <span className={styles.itemNumber}>{index + 1}</span>
            <span className={styles.itemTitle}><strong>{question.title}</strong><small>{question.topic}</small></span>
            {marked && <Bookmark size={15} fill="currentColor" aria-label="Flagged for review" />}
            <span className={styles.badge} data-status={status}>{status === "correct" ? <Check size={13} aria-hidden="true" /> : status === "incorrect" ? <X size={13} aria-hidden="true" /> : null}{STATUS_LABEL[status]}</span>
            <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
          </button>
          {expanded && <div id={"detail-" + question.id} className={styles.itemBody}>
            <p className={styles.itemPrompt}><MathText>{question.prompt}</MathText></p>
            {status !== "correct" && <p className={styles.yours}><span>Your answer</span>{answer.trim() ? <b><MathText>{answer}</MathText></b> : <em>No answer</em>}</p>}
            <WorkedSolution question={question} result={status === "correct" ? "correct" : "solution"} />
          </div>}
        </li>;
      })}</ul>
    </section>
  </div>;
}
