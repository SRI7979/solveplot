"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode, type Ref, type RefObject } from "react";
import { Bookmark, Check, ChevronDown, ExternalLink, MapPin, X } from "lucide-react";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import SolutionMethods from "@/components/solution-methods";
import SolutionExplanation from "@/components/solution-explanation";
import type { CalculatorDock } from "@/lib/calculator-layout";
import { parseBankNumber } from "@/lib/question-bank-answer";
import { bankSolverSolution } from "@/lib/question-bank-solution";
import type { PredictionQuestion } from "@/lib/predictions";
import { BankCalculatorPanel, BankCalculatorSkeleton } from "../question-bank/bank-calculator-panel";
import { BankStudyToolbar, HighlightablePrompt, MathReference, QuestionNotes } from "../question-bank/bank-study-tools";
import BankHelpPanel, { useMobileHelp, type BankHelpTab } from "../question-bank/bank-help-panel";
import type { Tutor } from "@/components/tutor-panel";
import { CalculatorIcon } from "../question-bank/bank-icons";
import bank from "../question-bank/bank-exercise.module.css";
import styles from "./prediction-exam.module.css";

// The exam screens borrow the question bank's practice chrome (toolbar, footer,
// choice cards, navigator, calculator panel) so both sections feel like one product.
const CalculatorView = dynamic(() => import("@/components/desmos-calculator"), { ssr: false });
type CalculatorRow = { latex: string; purpose: string };
type GraphBounds = NonNullable<PredictionQuestion["solution"]["graphBounds"]>;
const NO_ROWS: CalculatorRow[] = [];

/** Lets a worked solution put its Desmos lines into the calculator that belongs to the exam screen. */
const ExamCalculatorContext = createContext<((question: PredictionQuestion) => void) | null>(null);
const HAS_DESMOS = Boolean(process.env.NEXT_PUBLIC_DESMOS_API_KEY);
const FALLBACK_CALCULATOR = "https://www.desmos.com/testing/collegeboard/graphing";

/** Typeset a valid numeric entry, so 3/2 previews as a fraction before it is checked. */
function answerPreview(value: string) {
  if (parseBankNumber(value) === null) return null;
  const clean = value.trim().replaceAll("−", "-").replace(/\s*\/\s*/g, "/").replace(/^\+/, "");
  const [top, bottom] = clean.split("/");
  if (bottom === undefined) return clean;
  return top.startsWith("-") ? `-\\frac{${top.slice(1)}}{${bottom}}` : `\\frac{${top}}{${bottom}}`;
}

export function ExamModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={`${bank.modal} ${styles.modal}`} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <header><h2 id={titleId}>{title}</h2><button type="button" className={bank.iconButton} onClick={onClose} aria-label="Close"><X size={21} /></button></header>
    {children}
  </dialog>;
}

type Annotation = { note: string; marks: string[] };
const EMPTY_ANNOTATION: Annotation = { note: "", marks: [] };
const subscribeMount = () => () => {};
const serverMounted = () => false;
const clientMounted = () => true;

function readAnnotation(key: string): Annotation {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return typeof value?.note === "string" && Array.isArray(value.marks) && value.marks.every((mark: unknown) => typeof mark === "string")
      ? value : EMPTY_ANNOTATION;
  } catch { return EMPTY_ANNOTATION; }
}

/** Keep annotations with the current account's practice or timed attempt, including after refresh. */
function useExamAnnotation(key: string) {
  const mounted = useSyncExternalStore(subscribeMount, clientMounted, serverMounted);
  const saved = useMemo(() => mounted ? readAnnotation(key) : EMPTY_ANNOTATION, [mounted, key]);
  const [drafts, setDrafts] = useState<Record<string, Annotation>>({});
  const annotation = drafts[key] ?? saved;
  function save(patch: Partial<Annotation>) {
    const next = { ...annotation, ...patch };
    setDrafts(previous => ({ ...previous, [key]: next }));
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep working in memory if device storage is unavailable. */ }
  }
  return { annotation, save };
}

type FrameProps = {
  /** Screen-reader heading, e.g. "Question 6 of 44". */
  heading: string;
  headingRef?: Ref<HTMLHeadingElement>;
  title: string;
  /** The back or leave control, styled with the bank's exit button. */
  exit: ReactNode;
  directions: ReactNode;
  /** The countdown for a timed test. */
  center: ReactNode;
  calculatorKey: string;
  /** Called on Escape; without it Escape does nothing, so a test is never dropped by accident. */
  onEscape?: () => void;
  question: PredictionQuestion;
  correct?: boolean;
  help?: { tab: BankHelpTab | null; tutor: Tutor; onTabChange: (tab: BankHelpTab) => void; onClose: () => void };
  footer: ReactNode;
  /** Extra modal dialogs, rendered beside the directions as direct children of the exam screen. */
  overlays?: ReactNode;
  children: (prompt: ReactNode) => ReactNode;
};

export function ExamFrame({ heading, headingRef, title, exit, directions, center, calculatorKey, onEscape, question, correct, help, footer, overlays, children }: FrameProps) {
  const headingId = useId();
  const [studyModal, setStudyModal] = useState<"directions" | "notes" | "reference" | null>(null);
  const [highlightMode, setHighlightMode] = useState(false);
  const { annotation, save } = useExamAnnotation(`solveplot-annotations:${calculatorKey}:${question.id}`);
  const [helpWidth, setHelpWidth] = useState<number | null>(null);
  const mobileHelp = useMobileHelp();
  const showingHelp = Boolean(help?.tab);
  const mobilePanel = mobileHelp && showingHelp;
  const [calculator, setCalculator] = useState(false);
  const [dock, setDock] = useState<CalculatorDock>(null);
  const [dockWidth, setDockWidth] = useState<number | null>(null);
  const [rows, setRows] = useState(NO_ROWS);
  const [bounds, setBounds] = useState<GraphBounds | null>(null);
  const [revision, setRevision] = useState(0);
  const loadSolution = useCallback((question: PredictionQuestion) => {
    setRows(question.solution.rows.map(row => ({ latex: row.latex, purpose: row.explanation })));
    setBounds(question.solution.graphBounds ?? null);
    setRevision(value => value + 1);
    setCalculator(true);
    if (mobilePanel) help?.onClose();
  }, [mobilePanel, help]);
  const loader = HAS_DESMOS ? loadSolution : null;
  const style = {
    ...(dockWidth === null ? {} : { "--bank-calculator-preferred-width": `${dockWidth}px` }),
    ...(helpWidth === null ? {} : { "--bank-help-preferred-width": `${helpWidth}px` }),
  } as CSSProperties;
  const frameProps = {
    "aria-labelledby": headingId,
    "data-calculator-dock": calculator && dock && !showingHelp ? dock : undefined,
    "data-help-open": showingHelp,
    className: `${bank.practice} ${styles.frame}`,
    style,
  };
  return <PracticeDialog {...frameProps} onEscape={showingHelp ? help?.onClose : onEscape}>
    <CalculatorVerificationProvider><ExamCalculatorContext.Provider value={loader}>
    {correct && <div className={bank.correctGlow} data-flash="true" aria-hidden="true" data-bank-correct-glow />}
    <h1 data-exam-heading ref={headingRef} id={headingId} tabIndex={-1} className={bank.srOnly}>{heading}</h1>
    <div className={`${bank.practiceMain} ${styles.main}`}>
      <header className={`${bank.practiceToolbar} ${styles.toolbar}`} inert={mobilePanel}>
        <div className={bank.navigation}>
          {exit}
          <div className={bank.setTitle}><strong>{title}</strong>
            <button type="button" className={bank.directions} onClick={() => setStudyModal("directions")}><span>Directions</span><ChevronDown size={15} /></button></div>
        </div>
        {center && <div className={bank.timer}>{center}</div>}
        <BankStudyToolbar highlightMode={highlightMode} onHighlight={() => { window.getSelection()?.removeAllRanges(); setHighlightMode(value => !value); }}
          onReference={() => setStudyModal("reference")} onNotes={() => setStudyModal("notes")}
          calculator={HAS_DESMOS
            ? <button type="button" className={bank.quietButton} aria-label="Calculator" aria-pressed={calculator} onClick={() => setCalculator(value => !value)}><CalculatorIcon size={18} /><span>Calculator</span></button>
            : <a className={bank.quietButton} href={FALLBACK_CALCULATOR} target="_blank" rel="noreferrer" aria-label="Calculator, opens in a new tab"><CalculatorIcon size={18} /><span>Calculator</span></a>} />
      </header>
      <div className={bank.practiceWorkspace}><div className={bank.practiceBody} inert={mobilePanel}>{children(
        <HighlightablePrompt className={`${bank.prompt} ${styles.prompt}`} prompt={question.prompt} marks={annotation.marks} highlighting={highlightMode}
          onChange={marks => save({ marks })} />
      )}</div></div>
      <footer className={`${bank.questionFoot} ${styles.footer}`} inert={mobilePanel} data-bank-practice-footer>{footer}</footer>
    </div>
    {help?.tab && <BankHelpPanel tab={help.tab} tutor={help.tutor} mobile={mobileHelp} onWidthChange={setHelpWidth}
      onTabChange={help.onTabChange} onClose={help.onClose}>
      {help.tab === "solution" && <WorkedSolution question={question} result={correct ? "correct" : "solution"} />}
    </BankHelpPanel>}
    {HAS_DESMOS && <BankCalculatorPanel open={calculator && !mobilePanel} onClose={() => setCalculator(false)} dock={showingHelp ? null : dock} onDockChange={next => { setDock(next); if (next && showingHelp) help?.onClose(); }} onDockWidthChange={setDockWidth}>
      <CalculatorView loadingFallback={<BankCalculatorSkeleton />} expressions={rows} bounds={rows.length ? bounds : null} revision={revision} initialExpressionsOpen openExpressionsOnLoad bare stateKey={calculatorKey} />
    </BankCalculatorPanel>}
    {studyModal === "notes" && <ExamModal title="Your notes" onClose={() => setStudyModal(null)}>
      <QuestionNotes value={annotation.note} onChange={note => save({ note })} onDone={() => setStudyModal(null)} />
    </ExamModal>}
    {studyModal === "reference" && <ExamModal title="SAT Math reference" onClose={() => setStudyModal(null)}><MathReference /></ExamModal>}
    {studyModal === "directions" && <ExamModal title="Directions" onClose={() => setStudyModal(null)}>
      {directions}
      <button type="button" className={bank.primary} onClick={() => setStudyModal(null)}>Got it</button>
    </ExamModal>}
    {overlays}
    </ExamCalculatorContext.Provider></CalculatorVerificationProvider>
  </PracticeDialog>;
}

function PracticeDialog({ onEscape, children, ...props }: ComponentProps<"dialog"> & { onEscape?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLElement>("[data-exam-heading]")?.focus({ preventScroll: true });
    return () => element?.close();
  }, []);
  return <dialog {...props} ref={dialog}
    onCancel={event => {
      if (event.target === event.currentTarget) { event.preventDefault(); onEscape?.(); }
    }}
    onKeyDownCapture={event => {
      if (event.key === "Escape" && (event.target as HTMLElement).closest("dialog") === event.currentTarget
        && event.currentTarget.querySelector('[data-motion="fullscreen"][aria-pressed="true"]')) event.preventDefault();
    }}>{children}</dialog>;
}

export type ChoiceState = "correct" | "incorrect" | undefined;

export function AnswerChoices({ question, name, value, onChange, stateOf, crossOut, eliminated, onEliminate }: {
  question: PredictionQuestion; name: string; value: string; onChange: (value: string) => void;
  stateOf: (choice: string) => ChoiceState; crossOut: boolean; eliminated: string[]; onEliminate: (choice: string) => void;
}) {
  return <fieldset className={bank.choices} data-cross-out={crossOut}><legend className={bank.srOnly}>Choose an answer</legend>
    {(question.choices ?? []).map((choice, index) => {
      const letter = String.fromCharCode(65 + index);
      const state = stateOf(choice);
      const out = eliminated.includes(choice);
      return <div className={bank.choiceRow} key={choice}>
        <div className={bank.choiceCard} data-state={state}>
          <label className={`${bank.choice} ${styles.choice}`} data-selected={value === choice} data-state={state} data-eliminated={out}>
            <input type="radio" name={name} value={choice} disabled={out} checked={!out && value === choice} onChange={() => onChange(choice)} />
            <span className={`${bank.choiceLetter} ${styles.letter}`}>{state ? <><span className={bank.srOnly}>{letter}</span>{state === "correct" ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}</> : letter}</span>
            <span className={bank.choiceText}><MathText>{choice}</MathText></span>
            {state && <span className={bank.srOnly}>{state === "correct" ? "Correct answer" : "Incorrect"}</span>}
          </label>
        </div>
        {crossOut && <button type="button" className={bank.eliminate} aria-label={`${out ? "Restore" : "Cross out"} choice ${letter}`} aria-pressed={out} onClick={() => { if (!out && value === choice) onChange(""); onEliminate(choice); }}>{out ? "Undo" : letter}</button>}
      </div>;
    })}
  </fieldset>;
}

export function CrossOutToggle({ pressed, onToggle }: { pressed: boolean; onToggle: () => void }) {
  return <button type="button" className={bank.crossOutToggle} aria-pressed={pressed} aria-label="Cross out answer choices" title="Cross out answer choices" onClick={onToggle}><span>ABC</span></button>;
}

export function NumericAnswer({ id, value, onChange, onSubmit, result }: {
  id: string; value: string; onChange: (value: string) => void; onSubmit?: () => void; result?: "correct" | "incorrect";
}) {
  const preview = answerPreview(value);
  return <div className={bank.numeric} data-state={result}>
    <label htmlFor={id} className={bank.answerLabel}>Your answer
      <span className={bank.resultLabel} role="status">{result ? (result === "correct" ? "Correct" : "Incorrect") : ""}</span>
    </label>
    <div className={`${bank.numericEntry} ${styles.entry}`} data-textbox>
      <span className={bank.answerBadge} data-visible={Boolean(result)} aria-hidden="true">{result === "correct" ? <Check size={19} /> : <X size={19} />}</span>
      <input id={id} value={value} maxLength={200} inputMode="text" autoComplete="off" placeholder="Enter a number or fraction" aria-describedby={`${id}-hint`} aria-invalid={result === "incorrect" || undefined}
        onChange={event => onChange(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && value.trim()) onSubmit?.(); }} />
    </div>
    <div id={`${id}-hint`} className={bank.preview} data-checked={Boolean(result)} aria-hidden={Boolean(result)}>
      {preview !== null ? <><small>Answer preview</small><MathExpression latex={preview} /></> : <small>Fractions such as 3/2 are accepted</small>}
    </div>
  </div>;
}

export type NavigatorItem = { id: string; label: string; status?: "new" | "answered"; current: boolean; marked?: boolean };

/** The question grid that opens above the footer, as in the question bank. */
export function QuestionNavigator({ id, title, items, legend, triggerRef, onPick, onClose }: {
  id: string; title: string; items: NavigatorItem[]; legend?: boolean; triggerRef: RefObject<HTMLButtonElement | null>;
  onPick: (index: number) => void; onClose: (returnFocus: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    panel.current?.querySelector<HTMLButtonElement>("[aria-current=step]")?.focus({ preventScroll: true });
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !triggerRef.current?.contains(target)) close.current(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [triggerRef]);
  return <div ref={panel} id={id} role="dialog" aria-label="Question navigator" className={bank.navigator}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(true); } }}>
    <header><strong>{title}</strong><button type="button" className={bank.iconButton} onClick={() => onClose(true)} aria-label="Close question navigator"><X size={18} /></button></header>
    {legend && <div className={bank.navLegend} aria-hidden="true">
      <span><MapPin size={14} /> Current</span><span><i data-status="new" /> Unanswered</span><span><i data-status="answered" /> Answered</span><span><Bookmark size={13} fill="currentColor" /> For review</span>
    </div>}
    <ol className={`${bank.navGrid} ${legend ? "" : styles.plainGrid}`}>{items.map((item, index) =>
      <li key={item.id}><button type="button" data-status={item.status} aria-current={item.current ? "step" : undefined} aria-label={item.label} onClick={() => onPick(index)}>
        {item.current && <MapPin className={bank.navPin} size={14} aria-hidden="true" />}
        {index + 1}
        {item.marked && <Bookmark className={bank.navFlag} size={12} fill="currentColor" aria-hidden="true" />}
      </button></li>)}
    </ol>
  </div>;
}

/** The question's Desmos-first solution, the same explanation the question bank shows, plus where the skill comes from. */
export function WorkedSolution({ question, result }: { question: PredictionQuestion; result: "correct" | "solution" }) {
  const solver = useMemo(() => bankSolverSolution(question), [question]);
  const load = useContext(ExamCalculatorContext);
  return <section className={styles.worked} data-result={result} aria-label="Worked solution">
    <SolutionMethods key={question.id} headerClassName={styles.workedHead}
      heading={result === "correct" ? <><Check size={18} aria-hidden="true" /> Correct. Here is the method</> : "Your solution"} mathSolution={question.solution.mathSolution}
      calculator={load && question.solution.rows.length > 0 && <button type="button" className={bank.quietButton + " " + styles.loadButton} onClick={() => load(question)}><CalculatorIcon size={16} /> Load calculator</button>}
      answer={<p className={styles.answerLine}><span>Answer</span><b><MathText>{question.answer}</MathText></b></p>}>
      <div className={styles.explanation}>
        <SolutionExplanation solution={solver} inlineTutor={false} saveControl={null} practiceControl={null} onShowCalculator={load && question.solution.rows.length > 0 ? () => load(question) : undefined} />
      </div>
    </SolutionMethods>
    <a className={styles.source} href={question.source.url} target="_blank" rel="noreferrer">Topic source: {question.source.title}<ExternalLink size={13} aria-hidden="true" /></a>
  </section>;
}
