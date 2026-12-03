"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from "react";
import { Bookmark, Check, ChevronDown, ExternalLink, MapPin, X } from "lucide-react";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import type { CalculatorDock } from "@/lib/calculator-layout";
import { parseBankNumber } from "@/lib/question-bank-answer";
import type { PredictionQuestion } from "@/lib/predictions";
import { BankCalculatorPanel, BankCalculatorSkeleton } from "../question-bank/bank-calculator-panel";
import { CalculatorIcon } from "../question-bank/bank-icons";
import bank from "../question-bank/bank-exercise.module.css";
import styles from "./prediction-exam.module.css";

// The exam screens borrow the question bank's practice chrome (toolbar, footer,
// choice cards, navigator, calculator panel) so both sections feel like one product.
const CalculatorView = dynamic(() => import("@/components/desmos-calculator"), { ssr: false });
const NO_ROWS: [] = [];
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
  return <dialog ref={ref} aria-labelledby={titleId} className={bank.modal} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <header><h2 id={titleId}>{title}</h2><button type="button" className={bank.iconButton} onClick={onClose} aria-label="Close"><X size={21} /></button></header>
    {children}
  </dialog>;
}

type FrameProps = {
  /** Screen-reader heading, e.g. "Question 6 of 44". */
  heading: string;
  headingRef?: Ref<HTMLHeadingElement>;
  title: string;
  /** The back or leave control, styled with the bank's exit button. */
  exit: ReactNode;
  directions: ReactNode;
  /** The middle of the toolbar: the countdown in a test, the topic in practice. */
  center: ReactNode;
  calculatorKey: string;
  /** Called on Escape; without it Escape does nothing, so a test is never dropped by accident. */
  onEscape?: () => void;
  /** Changes whenever the answer has just been confirmed correct, to replay the glow. */
  glow?: string;
  footer: ReactNode;
  /** Extra modal dialogs, rendered beside the directions as direct children of the exam screen. */
  overlays?: ReactNode;
  children: ReactNode;
};

export function ExamFrame({ heading, headingRef, title, exit, directions, center, calculatorKey, onEscape, glow, footer, overlays, children }: FrameProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [calculator, setCalculator] = useState(false);
  const [dock, setDock] = useState<CalculatorDock>(null);
  const [dockWidth, setDockWidth] = useState<number | null>(null);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  const style = dockWidth === null ? undefined : { "--bank-calculator-preferred-width": `${dockWidth}px` } as CSSProperties;
  return <dialog ref={dialog} className={bank.practice} aria-labelledby={headingId} data-calculator-dock={calculator && dock ? dock : undefined} style={style}
    onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); onEscape?.(); } }}
    onKeyDownCapture={event => {
      // Desmos uses Escape to leave its full-screen view; keep that from ending the exam screen too.
      if (event.key === "Escape" && (event.target as HTMLElement).closest("dialog") === event.currentTarget
        && event.currentTarget.querySelector('[data-motion="fullscreen"][aria-pressed="true"]')) event.preventDefault();
    }}>
    {glow && <div key={glow} className={bank.correctGlow} data-flash="true" aria-hidden="true" />}
    <h1 ref={headingRef} id={headingId} tabIndex={-1} className={bank.srOnly}>{heading}</h1>
    <div className={bank.practiceMain}>
      <header className={bank.practiceToolbar}>
        <div className={bank.navigation}>
          {exit}
          <div className={bank.setTitle}><strong>{title}</strong>
            <button type="button" className={bank.directions} onClick={() => setDirectionsOpen(true)}><span>Directions</span><ChevronDown size={15} /></button></div>
        </div>
        <div className={bank.timer}>{center}</div>
        <div className={bank.tools + " " + styles.soloTool} data-tools="solo">
          {HAS_DESMOS
            ? <button type="button" className={bank.quietButton} aria-label="Calculator" aria-pressed={calculator} onClick={() => setCalculator(value => !value)}><CalculatorIcon size={18} /><span>Calculator</span></button>
            : <a className={bank.quietButton} href={FALLBACK_CALCULATOR} target="_blank" rel="noreferrer" aria-label="Calculator, opens in a new tab"><CalculatorIcon size={18} /><span>Calculator</span><ExternalLink size={13} aria-hidden="true" /></a>}
        </div>
      </header>
      <div className={bank.practiceWorkspace}><div className={bank.practiceBody}>{children}</div></div>
      <footer className={bank.questionFoot} data-bank-practice-footer>{footer}</footer>
    </div>
    {HAS_DESMOS && <BankCalculatorPanel open={calculator} onClose={() => setCalculator(false)} dock={dock} onDockChange={setDock} onDockWidthChange={setDockWidth}>
      <CalculatorView loadingFallback={<BankCalculatorSkeleton />} expressions={NO_ROWS} bounds={null} revision={0} initialExpressionsOpen openExpressionsOnLoad bare stateKey={calculatorKey} />
    </BankCalculatorPanel>}
    {directionsOpen && <ExamModal title="Directions" onClose={() => setDirectionsOpen(false)}>
      {directions}
      <button type="button" className={bank.primary} onClick={() => setDirectionsOpen(false)}>Got it</button>
    </ExamModal>}
    {overlays}
  </dialog>;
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
          <label className={bank.choice} data-selected={value === choice} data-state={state} data-eliminated={out}>
            <input type="radio" name={name} value={choice} checked={value === choice} onChange={() => onChange(choice)} />
            <span className={bank.choiceLetter}>{state ? <><span className={bank.srOnly}>{letter}</span>{state === "correct" ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}</> : letter}</span>
            <span className={bank.choiceText}><MathText>{choice}</MathText></span>
            {state && <span className={bank.srOnly}>{state === "correct" ? "Correct answer" : "Incorrect"}</span>}
          </label>
        </div>
        {crossOut && <button type="button" className={bank.eliminate} aria-label={`${out ? "Restore" : "Cross out"} choice ${letter}`} aria-pressed={out} onClick={() => onEliminate(choice)}>{out ? "Undo" : letter}</button>}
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
    <div className={bank.numericEntry} data-textbox>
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

/** The answer, the reasoning and where the skill comes from. */
export function WorkedSolution({ question, result, children }: { question: PredictionQuestion; result: "correct" | "solution"; children?: ReactNode }) {
  return <section className={styles.worked} data-result={result} aria-label="Worked solution">
    <h2>{result === "correct" ? <><Check size={18} aria-hidden="true" /> Correct</> : "Worked solution"}</h2>
    <p className={styles.answerLine}><span>Answer</span><b><MathText>{question.answer}</MathText></b></p>
    <p className={styles.reasoning}><MathText>{question.solution}</MathText></p>
    <a className={styles.source} href={question.source.url} target="_blank" rel="noreferrer">Topic source: {question.source.title}<ExternalLink size={13} aria-hidden="true" /></a>
    {children}
  </section>;
}
