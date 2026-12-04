"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpenCheck, Bookmark, Calculator, Check, ChevronUp, Clock3, Flag, ListChecks } from "lucide-react";
import { moduleKey, restoreModule, settleModule, startModule, submitModule, toggleMarked, type ModuleAttempt } from "@/lib/prediction-attempt";
import { secondsUsed } from "@/lib/prediction-score";
import {
  MODULE_MINUTES, PREDICTION_FORMS, PREDICTION_SECTIONS, type PredictionForm, type PredictionQuestion, type PredictionSectionId,
} from "@/lib/predictions";
import type { BankDifficulty } from "@/lib/question-bank-types";
import DifficultyMix from "./difficulty-mix";
import { AnswerChoices, CrossOutToggle, ExamFrame, ExamModal, NumericAnswer, QuestionNavigator } from "./prediction-exam";
import bank from "../question-bank/bank-exercise.module.css";
import exam from "./prediction-exam.module.css";
import PredictionResults, { clock } from "./prediction-results";
import styles from "./prediction-test.module.css";

type TestProps = { scope: string; form: PredictionForm; questions: PredictionQuestion[] };

const subscribeMount = () => () => {};
const clockText = (seconds: number) => Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

function mixOf(questions: PredictionQuestion[]) {
  const mix: Record<BankDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
  for (const question of questions) mix[question.difficulty] += 1;
  return mix;
}

function BackLink() {
  return <Link className={styles.back} href="/predictions" prefetch={false}><ArrowLeft size={16} aria-hidden="true" /> December predictions</Link>;
}

/** The attempt lives in this tab's sessionStorage, so nothing renders until the client has it. */
function useMounted() {
  return useSyncExternalStore(subscribeMount, () => true, () => false);
}

function readAttempt(scope: string, form: PredictionForm, questions: PredictionQuestion[]): ModuleAttempt | null {
  try { return restoreModule(sessionStorage.getItem(moduleKey(scope, form)), questions.map(question => question.id), Date.now()); }
  catch { return null; }
}

type PlayerProps = TestProps & {
  /** The name in the toolbar, for example "Practice test 1 · Module 2". */
  title: string;
  intro: (start: () => void) => ReactNode;
  /** Shown once the module is over, whether it was submitted or the timer ran out. */
  finished: (attempt: ModuleAttempt, retake: () => void) => ReactNode;
  /** What the submit dialog says this ends and what comes next. */
  submit: { title: string; button: string; note: string };
  directions: string;
};

function ModulePlayer({ scope, form, questions, title, intro, finished, submit, directions }: PlayerProps) {
  const key = moduleKey(scope, form);
  const [attempt, setAttempt] = useState<ModuleAttempt | null>(() => readAttempt(scope, form, questions));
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
  // Runs from a click, never while rendering; the intro and results screens only receive it as a handler.
  function begin() {
    // eslint-disable-next-line react-hooks/purity
    const time = Date.now();
    setNow(time); setModal(null); setNavOpen(false); setEliminated({}); save(startModule(time));
  }
  function jump(index: number) {
    update(settled => ({ ...settled, index }));
    setModal(null); setNavOpen(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  // `begin` only writes the ref inside an event handler; it is not read while rendering.
  /* eslint-disable react-hooks/refs */
  if (!attempt) return <>{intro(begin)}</>;
  if (attempt.finished) return <>{finished(attempt, begin)}</>;
  /* eslint-enable react-hooks/refs */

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

  return <ExamFrame question={q} heading={`Question ${attempt.index + 1} of ${questions.length}`} headingRef={heading} title={title} calculatorKey={key + ":" + attempt.deadline}
    exit={<button type="button" className={bank.exitButton} aria-label="Leave test" onClick={() => setModal("leave")}><ArrowLeft size={19} /></button>}
    onEscape={() => setModal("leave")}
    center={<strong className={exam.clock} role="timer" aria-label="Time remaining" data-urgency={urgency}><Clock3 size={21} strokeWidth={1.7} />{clockText(left)}</strong>}
    directions={<><p>{directions}</p>
      <p>Use the calculator, reference, notes, and highlighter as you work. Answers and solutions open once you finish.</p></>}
    overlays={<>
      {modal === "leave" && <ExamModal title="Leave this test?" onClose={() => setModal(null)}>
        <p>Your timer keeps running while you are away, and your answers stay saved in this tab. Open this test from December predictions to pick up where you left off.</p>
        <div className={exam.modalActions}>
          <button type="button" className={bank.quietButton} onClick={() => setModal(null)}>Keep working</button>
          <Link className={bank.primary} href="/predictions" prefetch={false}>Leave test</Link>
        </div>
      </ExamModal>}
      {modal === "submit" && <ExamModal title={submit.title} onClose={() => setModal(null)}>
        <ul className={exam.facts}>
          <li>Answered<b>{answered} of {questions.length}</b></li>
          <li>Unanswered<b>{unanswered.length}</b></li>
          <li>Flagged for review<b>{attempt.marked.length}</b></li>
        </ul>
        {unanswered.length > 0 && <div className={styles.skipped}><span>Go back to</span>{unanswered.map(({ index }) =>
          <button type="button" key={index} onClick={() => jump(index)} aria-label={`Question ${index + 1}, unanswered`}>{index + 1}</button>)}</div>}
        <p>{submit.note}</p>
        <div className={exam.modalActions}>
          <button type="button" className={bank.quietButton} onClick={() => setModal(null)}>Keep working</button>
          <button type="button" className={bank.primary} onClick={() => update(settled => submitModule(settled, Date.now()))}>{submit.button}</button>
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
          : <button type="button" className={bank.nextButton} onClick={() => jump(attempt.index + 1)}>Next<ArrowRight size={17} /></button>}
      </div>
      {navOpen && <QuestionNavigator id={navId} title="Questions in this module" legend triggerRef={navTrigger} onClose={closeNavigator}
        items={questions.map((item, index) => {
          const done = Boolean(answerOf(item.id).trim());
          const isMarked = attempt.marked.includes(item.id);
          const label = [`Question ${index + 1}`, index === attempt.index && "current", done ? "answered" : "unanswered", isMarked && "flagged for review"].filter(Boolean).join(", ");
          return { id: item.id, label, status: done ? "answered" : "new", current: index === attempt.index, marked: isMarked };
        })}
        onPick={index => { closeNavigator(false); if (index !== attempt.index) jump(index); }} />}
    </>}>{prompt =>
    <article className={bank.question}>
      <div className={bank.questionTop}>
        <span className={`${bank.questionNumber} ${exam.number}`}>{attempt.index + 1}</span>
        <button type="button" className={bank.reviewButton} aria-pressed={marked} onClick={() => update(settled => toggleMarked(settled, q.id))}>
          <Bookmark size={17} fill={marked ? "currentColor" : "none"} />{marked ? "Flagged for review" : "Flag for review"}</button>
        {q.choices && <span className={bank.difficulty}><CrossOutToggle pressed={crossOut} onToggle={() => setCrossOut(value => !value)} /></span>}
      </div>
      {prompt}
      <div className={bank.answerArea}>
        {q.choices
          ? <AnswerChoices question={q} name={"answer-" + q.id} value={answerOf(q.id)} onChange={setAnswer} stateOf={() => undefined} crossOut={crossOut} eliminated={out}
            onEliminate={choice => setEliminated(map => ({ ...map, [q.id]: out.includes(choice) ? out.filter(item => item !== choice) : [...out, choice] }))} />
          : <NumericAnswer key={q.id} id={inputId} value={answerOf(q.id)} onChange={setAnswer} />}
      </div>
    </article>}
  </ExamFrame>;
}

const DIRECTIONS = [
  { icon: Clock3, title: "Timing", text: "The timer keeps running if you leave. Return in this tab to resume." },
  { icon: Flag, title: "Flag for review", text: "Return to any question and change your answer before submitting its module." },
  { icon: Calculator, title: "Calculator", text: "Open Desmos from the question toolbar whenever you need it." },
  { icon: BookOpenCheck, title: "Solutions", text: "Review your answers, worked solutions, and estimated score when you finish." },
];

type SectionModule = { form: PredictionForm; questions: PredictionQuestion[] };
const PART_KIND = ["Standard route", "Hard route"] as const;

function TestOverview({ title, description, modules, onStart }: {
  title: string; description: string; modules: SectionModule[]; onStart: () => void;
}) {
  const full = modules.length === 2;
  const count = modules.reduce((total, module) => total + module.questions.length, 0);
  return <div className={styles.page}>
    <BackLink />
    <header className={styles.heading}>
      <div>
        <h1>{title}</h1>
        <p className={styles.lede}>{description}</p>
      </div>
      <button type="button" className={styles.start} onClick={onStart}>
        {full ? "Start Module 1" : "Start timed module"}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </header>
    <div className={styles.overview}>
      <section className={styles.plan} aria-labelledby="plan-heading">
        <h2 id="plan-heading">Test outline</h2>
        <ul className={styles.metadata}>
          <li><ListChecks size={16} />{count} questions</li>
          <li><Clock3 size={16} />{modules.length * MODULE_MINUTES} minutes</li>
        </ul>
        <ol className={styles.route}>{modules.map((module, index) =>
          <li key={module.form}>
            <div className={styles.moduleTop}>
              <div><h3>{full ? `Module ${index + 1}` : "Question mix"}</h3>
                {full && <span>{PART_KIND[index]}</span>}</div>
              {full && <small>{module.questions.length} questions · {MODULE_MINUTES} min</small>}
            </div>
            <DifficultyMix mix={mixOf(module.questions)} />
          </li>)}
        </ol>
      </section>
      <aside className={styles.instructions} aria-labelledby="instructions-heading">
        <h2 id="instructions-heading">Before you begin</h2>
        <ul>{DIRECTIONS.map(({ icon: Icon, title: label, text }) => <li key={label}>
          <Icon size={17} aria-hidden="true" /><div><h3>{label}</h3><p>{text}</p></div>
        </li>)}</ul>
      </aside>
    </div>
  </div>;
}

/** A single module taken on its own, with its own estimated 100 to 400 score. */
export default function PredictionTest({ scope, form, questions }: TestProps) {
  const mounted = useMounted();
  if (!mounted) return <div className={styles.page} role="status">Loading test…</div>;
  const title = PREDICTION_FORMS[form].title;
  return <ModulePlayer scope={scope} form={form} questions={questions} title={title}
    directions={`You have ${MODULE_MINUTES} minutes for ${questions.length} questions. Move between questions, change your answers and flag questions for review until the timer ends.`}
    submit={{ title: "Submit this module?", button: "Submit module", note: "Submitting ends the timer and opens your results." }}
    intro={start => <TestOverview title={title} description={PREDICTION_FORMS[form].description} modules={[{ form, questions }]} onStart={start} />}
    finished={(attempt, retake) => <PredictionResults title={title} retakeLabel="Retake module" onRetake={retake}
      parts={[{ form, label: title, kind: null, questions, attempt }]} />} />;
}

/* ───────────────────────── A full Math section: two modules back to back ───────────────────────── */

/** Between the modules: Module 1 is locked in, and the harder route starts only when the student chooses. */
function ModuleReady({ first, nextCount, onStart }: { first: { answered: number; total: number; seconds: number | null }; nextCount: number; onStart: () => void }) {
  return <div className={styles.page}>
    <BackLink />
    <section className={styles.ready}>
      <div className={styles.readyHeading}>
        <span className={styles.readyIcon}><Check size={20} aria-hidden="true" /></span>
        <h1>Module 1 is submitted</h1>
      </div>
      <p className={styles.lede}>Your answers are saved. You answered {first.answered} of {first.total} questions{first.seconds !== null && <> in {clock(first.seconds)}</>}.</p>
      <div className={styles.readyNext}>
        <div><h2>Module 2</h2><span>Hard route</span></div>
        <ul className={styles.metadata}><li><ListChecks size={16} />{nextCount} questions</li><li><Clock3 size={16} />{MODULE_MINUTES} minutes</li></ul>
        <p>Your next timer starts when you begin. Your combined score and solutions will be available after this module.</p>
      </div>
      <button type="button" className={styles.start} onClick={onStart}>Start Module 2<ArrowRight size={16} aria-hidden="true" /></button>
    </section>
  </div>;
}

/** Practice test 1 or 2: Module 1, a short ready screen, Module 2, then one combined result out of 800. */
export function PredictionSection({ scope, id, modules }: { scope: string; id: PredictionSectionId; modules: [SectionModule, SectionModule] }) {
  const mounted = useMounted();
  return mounted ? <SectionPlayer scope={scope} id={id} modules={modules} /> : <div className={styles.page} role="status">Loading test…</div>;
}

function SectionPlayer({ scope, id, modules }: { scope: string; id: PredictionSectionId; modules: [SectionModule, SectionModule] }) {
  const meta = PREDICTION_SECTIONS[id];
  const [first, second] = modules;
  const [epoch, setEpoch] = useState(0);
  const [phase, setPhase] = useState<1 | 2>(() => readAttempt(scope, first.form, first.questions)?.finished ? 2 : 1);

  function startSecond() {
    try { sessionStorage.setItem(moduleKey(scope, second.form), JSON.stringify(startModule(Date.now()))); } catch { /* The module then opens at its own start screen. */ }
    setPhase(2);
  }
  function retake() {
    try { for (const part of modules) sessionStorage.removeItem(moduleKey(scope, part.form)); } catch { /* A stale attempt is replaced when the next one starts. */ }
    setPhase(1);
    setEpoch(value => value + 1);
  }
  function readyFor() {
    const attempt = readAttempt(scope, first.form, first.questions);
    return {
      answered: attempt ? first.questions.filter(question => attempt.answers[question.id]?.trim()).length : 0,
      total: first.questions.length,
      seconds: attempt ? secondsUsed(attempt.deadline, attempt.finishedAt, MODULE_MINUTES) : null,
    };
  }

  if (phase === 1) {
    return <ModulePlayer key={first.form + epoch} scope={scope} form={first.form} questions={first.questions} title={`${meta.title} · Module 1`}
      directions={`Module 1 has ${first.questions.length} questions and ${MODULE_MINUTES} minutes. Move between questions, change your answers and flag questions for review until the timer ends. Module 2 starts only when you choose.`}
      submit={{ title: "Submit Module 1?", button: "Submit Module 1", note: "Submitting locks Module 1 and ends its timer. You can take a breath before Module 2 starts." }}
      intro={start => <TestOverview title={meta.title} description="A timed SAT Math section with a standard first module and a harder second module. Finish both for a practice score out of 800." modules={modules} onStart={start} />}
      finished={() => <ModuleReady nextCount={second.questions.length} first={readyFor()} onStart={startSecond} />} />;
  }
  return <ModulePlayer key={second.form + epoch} scope={scope} form={second.form} questions={second.questions} title={`${meta.title} · Module 2`}
    directions={`Module 2 has ${second.questions.length} questions and ${MODULE_MINUTES} minutes. Move between questions, change your answers and flag questions for review until the timer ends.`}
    submit={{ title: "Submit Module 2?", button: "Submit and see my score", note: "Submitting ends the timer and opens your section score." }}
    intro={start => <ModuleReady nextCount={second.questions.length} first={readyFor()} onStart={start} />}
    finished={attempt => {
      const one = readAttempt(scope, first.form, first.questions);
      if (!one) return <div className={styles.page}><BackLink /><p className={styles.ready}>Module 1 was not found in this tab. <button type="button" className={styles.start} onClick={retake}>Start this test again</button></p></div>;
      return <PredictionResults title={meta.title} retakeLabel="Retake this test" onRetake={retake}
        parts={[
          { form: first.form, label: "Module 1", kind: PART_KIND[0], questions: first.questions, attempt: one },
          { form: second.form, label: "Module 2", kind: PART_KIND[1], questions: second.questions, attempt },
        ]} />;
    }} />;
}
