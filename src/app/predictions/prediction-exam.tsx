"use client";

import {examStorage} from "@/lib/study-sync";
import { QuestionChoices, QuestionFooter, QuestionToolbar, type ChoiceState } from "@/components/study/question-layout";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import MathText from "@/components/math-text";
import SolutionMethods from "@/components/solution-methods";
import SolutionExplanation from "@/components/solution-explanation";
import type { CalculatorDock } from "@/lib/calculator-layout";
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

export function ExamModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={bank.modal} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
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
    const value = JSON.parse(examStorage.getItem(key) ?? "null");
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
    try { examStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep working in memory if device storage is unavailable. */ }
  }
  return { annotation, save };
}

type FrameProps = {
  /** Screen-reader heading, e.g. "Question 6 of 44". */
  heading: string;
  progress: number;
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

export function ExamFrame({ heading, progress, headingRef, title, exit, directions, center, calculatorKey, onEscape, question, correct, help, footer, overlays, children }: FrameProps) {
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
    className: bank.practice,
    style,
  };
  return <PracticeDialog {...frameProps} onEscape={showingHelp ? help?.onClose : onEscape}>
    <CalculatorVerificationProvider><ExamCalculatorContext.Provider value={loader}>
    <h1 data-exam-heading ref={headingRef} id={headingId} tabIndex={-1} className={bank.srOnly}>{heading}</h1>
    <div className={bank.practiceMain}>
      <QuestionToolbar title={title} exit={exit} inert={mobilePanel} timer={center}
        progress={progress} directions={() => setStudyModal("directions")} tools={
        <BankStudyToolbar highlightMode={highlightMode} onHighlight={() => { window.getSelection()?.removeAllRanges(); setHighlightMode(value => !value); }}
          onReference={() => setStudyModal("reference")} onNotes={() => setStudyModal("notes")}
          calculator={HAS_DESMOS
            ? <button type="button" className={bank.quietButton} aria-label="Calculator" aria-pressed={calculator} onClick={() => setCalculator(value => !value)}><CalculatorIcon size={18} /><span>Calculator</span></button>
            : <a className={bank.quietButton} href={FALLBACK_CALCULATOR} target="_blank" rel="noreferrer" aria-label="Calculator, opens in a new tab"><CalculatorIcon size={18} /><span>Calculator</span></a>} />
      } />
      <div className={bank.practiceWorkspace}><div className={bank.practiceBody} inert={mobilePanel}>{children(
        <HighlightablePrompt className={bank.prompt} prompt={question.prompt} marks={annotation.marks} highlighting={highlightMode}
          onChange={marks => save({ marks })} />
      )}</div></div>
      <QuestionFooter inert={mobilePanel}>{footer}</QuestionFooter>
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

export function AnswerChoices({ question, name, value, onChange, stateOf, crossOut, eliminated, onEliminate }: {
  question: PredictionQuestion; name: string; value: string; onChange: (value: string) => void;
  stateOf: (choice: string) => ChoiceState; crossOut: boolean; eliminated: string[]; onEliminate: (choice: string) => void;
}) {
  const choices = question.choices ?? [];
  return <QuestionChoices math choices={choices} name={name}
    selected={choices.indexOf(value)} onPick={i => onChange(choices[i])}
    stateOf={stateOf} hidden={eliminated.map(choice => choices.indexOf(choice))}
    onStrike={crossOut ? i => {
      if (value === choices[i]) onChange("");
      onEliminate(choices[i]);
    } : undefined} />;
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
    {!question.source.frameworkOnly && <a className={styles.source} href={question.source.url} target="_blank" rel="noreferrer">Topic source: {question.source.title}<ExternalLink size={13} aria-hidden="true" /></a>}
  </section>;
}
