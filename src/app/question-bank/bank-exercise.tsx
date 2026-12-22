"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, ChevronUp, Clock3, ExternalLink, LockKeyhole, MapPin, Pause, Play, Timer, X } from "lucide-react";
import { SolutionIcon, CalculatorIcon, HighlightIcon, HintIcon, SolvePlotTutorIcon, ReferenceIcon, NotesIcon } from "./bank-icons";
import SolutionExplanation from "@/components/solution-explanation";
import { bankSolverSolution } from "@/lib/question-bank-solution";
import { BankCalculatorPanel, BankCalculatorSkeleton } from "./bank-calculator-panel";
import dynamic from "next/dynamic";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import MathText from "@/components/math-text";
import MathExpression from "@/components/math-expression";
import { useTutor, type Tutor } from "@/components/tutor-panel";
import { useGuestAuth } from "@/components/guest-auth-provider";
import { useQuestionBankProgress, updateBankAttempt, saveBankAnnotation } from "@/components/use-question-bank-progress";
import { gradeBankAnswer, parseBankNumber } from "@/lib/question-bank-answer";
import { bankPromptParts, selectedBankPromptParts } from "@/lib/question-bank-highlights";
import { useBankStopwatch } from "@/components/use-bank-stopwatch";
import BankPrompt from "@/components/bank-prompt";
import promptStyles from "@/components/bank-prompt.module.css";
import type { QuestionBankQuestion } from "@/lib/question-bank-types";
import type { CalculatorDock } from "@/lib/calculator-layout";
import DifficultyMeter from "./difficulty-meter";
import { bankPracticeStatus, readEliminatedChoices } from "@/lib/question-bank-practice-state";
import styles from "./bank-exercise.module.css";
import BankHelpPanel, { type BankHelpTab } from "./bank-help-panel";

const mobileHelpQuery = "(max-width: 900px)";
function subscribeMobileHelp(callback: () => void) {
  const media = window.matchMedia(mobileHelpQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
const getMobileHelp = () => window.matchMedia(mobileHelpQuery).matches;
const getServerMobileHelp = () => false;

const EMPTY_ROWS: { latex: string; purpose: string }[] = [];
const DesmosCalculator = dynamic(() => import("@/components/desmos-calculator"), {
  ssr: false,
  loading: () => <BankCalculatorSkeleton />,
});

function timeLabel(ms: number) { const secs = Math.floor(ms / 1000); return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`; }
/** Typeset a valid numeric entry, so 3/2 previews as a fraction before it is checked. */
function answerPreview(value: string) {
  if (parseBankNumber(value) === null) return null;
  const clean = value.trim().replaceAll("−", "-").replace(/\s*\/\s*/g, "/").replace(/^\+/, "");
  const [top, bottom] = clean.split("/");
  if (bottom === undefined) return clean;
  return top.startsWith("-") ? `-\\frac{${top.slice(1)}}{${bottom}}` : `\\frac{${top}}{${bottom}}`;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={styles.modal} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <header><h2 id={titleId}>{title}</h2><button className={styles.iconButton} onClick={onClose} aria-label="Close"><X size={21} /></button></header>{children}
  </dialog>;
}


export default function BankExercise({ question, skillTitle, scope, attemptId, position, total, items, stopwatchEnabled, onStopwatchEnabledChange, onExit, onBack, onNext, onJump }: {
  question: QuestionBankQuestion; skillTitle?: string; scope: string; attemptId: string; position: number; total: number;
  /** The questions in this practice set, in order; locked ones need sign-in. */
  items?: { id: string; locked: boolean; attemptId?: string }[];
  stopwatchEnabled?: boolean; onStopwatchEnabledChange?: (enabled: boolean) => void;
  onExit: () => void; onBack?: () => void; onNext?: () => void; onJump?: (index: number) => void;
}) {
  const { progress, syncStatus } = useQuestionBankProgress(scope);
  const attempt = progress.attempts[attemptId];
  const annotation = progress.annotations[question.id];
  const { requireSignIn } = useGuestAuth();
  const [paused, setPaused] = useState(false);
  const [localTiming, setLocalTiming] = useState(false);
  const timingEnabled = stopwatchEnabled ?? localTiming;
  const [timerHidden, setTimerHidden] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calculatorRows, setCalculatorRows] = useState(EMPTY_ROWS);
  const [calculatorRevision, setCalculatorRevision] = useState(0);
  const [calculatorDock, setCalculatorDock] = useState<CalculatorDock>(null);
  const [calculatorWidth, setCalculatorWidth] = useState<number | null>(null);
  const [helpTab, setHelpTab] = useState<BankHelpTab | null>(null);
  const [helpWidth, setHelpWidth] = useState<number | null>(null);
  const showSolution = helpTab === "solution";
  const mobileHelp = useSyncExternalStore(subscribeMobileHelp, getMobileHelp, getServerMobileHelp);
  const helpOpener = useRef<HTMLElement | null>(null);
  const askButton = useRef<HTMLButtonElement>(null);
  const solutionButton = useRef<HTMLButtonElement>(null);
  const [modal, setModal] = useState<"notes" | "reference" | "hint" | "directions" | null>(null);
  const [highlightMode, setHighlightMode] = useState(false);
  const [highlightNotice, setHighlightNotice] = useState("");
  const [notice, setNotice] = useState("");
  // Keep the checked history, but don't grade an edited draft just because its
  // text matches an earlier answer. Retain this UI state across local reopens.
  const draftKey = `solveplot-bank-answer-draft:${scope}:${attemptId}`;
  const [dismissedCheck, setDismissedCheck] = useState<string | null>(() => {
    try { return sessionStorage.getItem(draftKey); } catch { return null; }
  });
  const [feedbackPulse, setFeedbackPulse] = useState<{ id: number; correct: boolean } | null>(null);
  const answerArea = useRef<HTMLDivElement>(null);
  const answerInputId = useId();
  useEffect(() => {
    if (!feedbackPulse || feedbackPulse.correct || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = answerArea.current?.animate([
      { transform: "translateX(0)" }, { transform: "translateX(-3px)" },
      { transform: "translateX(3px)" }, { transform: "translateX(-2px)" }, { transform: "translateX(0)" },
    ], { duration: 240, easing: "ease-out" });
    return () => animation?.cancel();
  }, [feedbackPulse]);
  const eliminationKey = `solveplot-bank-eliminated:${scope}:${attemptId}`;
  const [eliminated, setEliminated] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return readEliminatedChoices(localStorage.getItem(eliminationKey), question.choices); } catch { return []; }
  });
  function toggleEliminated(choice: string) {
    const next = eliminated.includes(choice) ? eliminated.filter(item => item !== choice) : [...eliminated, choice];
    setEliminated(next);
    try { localStorage.setItem(eliminationKey, JSON.stringify(next)); } catch { /* Practice remains usable without device storage. */ }
  }
  const [crossOut, setCrossOut] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const navId = useId();
  const navTrigger = useRef<HTMLButtonElement>(null);
  const navPanel = useRef<HTMLDivElement>(null);
  const practiceRef = useRef<HTMLDialogElement>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const questionHeadingId = useId();
  const promptRef = useRef<HTMLParagraphElement>(null);
  const pendingHighlightSelection = useRef<string[]>([]);
  const solverSolution = useMemo(() => bankSolverSolution(question), [question]);
  useEffect(() => {
    const dialog = practiceRef.current;
    const scrollLocks = [document.documentElement, document.body].map(element => ({
      element,
      properties: ["overflow", "overscroll-behavior"].map(name => ({
        name,
        value: element.style.getPropertyValue(name),
        priority: element.style.getPropertyPriority(name),
      })),
    }));
    for (const { element } of scrollLocks) {
      element.style.setProperty("overflow", "hidden");
      element.style.setProperty("overscroll-behavior", "none");
    }
    // A native modal makes the workspace behind practice inert and contains
    // keyboard focus, while newer Notes/Reference/Auth dialogs can open above it.
    dialog?.showModal();
    questionHeadingRef.current?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      for (const { element, properties } of scrollLocks) {
        for (const { name, value, priority } of properties) {
          if (value) element.style.setProperty(name, value, priority);
          else element.style.removeProperty(name);
        }
      }
    };
  }, [attemptId]);
  const tutor = useTutor({ kind: "bank", questionId: question.id });
  const answer = attempt?.answer ?? "";
  const lastCheck = attempt?.lastCheck;
  const answerEdited = Boolean(lastCheck && dismissedCheck === lastCheck.at);
  const currentCheck = !answerEdited && lastCheck?.answer === answer ? lastCheck : null;
  const finished = currentCheck?.correct === true;
  const stopwatch = useBankStopwatch({ scope, attemptId, savedElapsedMs: attempt?.elapsedMs ?? 0, active: timingEnabled && !paused && !finished && !showSolution && !modal });

  const preview = question.choices ? null : answerPreview(answer);
  // A wrong check marks only the attempted choice; the solution is an explicit reveal.
  const choiceState = (choice: string) => (showSolution || currentCheck?.correct) && choice === question.answer ? "correct"
    : currentCheck && answer === choice ? (currentCheck.correct ? "correct" : "incorrect") : undefined;

  useEffect(() => {
    if (!navOpen) return;
    navPanel.current?.querySelector<HTMLButtonElement>("[aria-current=step]")?.focus({ preventScroll: true });
    function dismiss(event: PointerEvent) {
      const target = event.target as Node;
      if (!navPanel.current?.contains(target) && !navTrigger.current?.contains(target)) setNavOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [navOpen]);
  function closeNavigator(restoreFocus = false) { setNavOpen(false); if (restoreFocus) navTrigger.current?.focus(); }

  function setAnswer(value: string) {
    setDismissedCheck(lastCheck?.at ?? null);
    try { if (lastCheck) sessionStorage.setItem(draftKey, lastCheck.at); } catch { /* In-memory draft feedback still works. */ }
    updateBankAttempt(scope, attemptId, { answer: value }); setNotice(""); setFeedbackPulse(null);
  }
  function check() {
    if (!question.choices && parseBankNumber(answer) === null) { setNotice("Enter a number or fraction, such as 3/2"); return; }
    const result = gradeBankAnswer(question, answer);
    setDismissedCheck(null);
    try { sessionStorage.removeItem(draftKey); } catch { /* Optional UI persistence. */ }
    updateBankAttempt(scope, attemptId, { answer, checked: true, correct: result, elapsedMs: stopwatch.flush() });
    setFeedbackPulse(previous => ({ id: (previous?.id ?? 0) + 1, correct: result }));
  }
  function rememberHelpOpener() {
    setCalculatorDock(null);
    if (document.activeElement instanceof HTMLElement && !document.activeElement.closest("[data-bank-help-panel]")) helpOpener.current = document.activeElement;
  }
  function closeHelp() {
    const fallback = helpTab === "solution" ? solutionButton.current : askButton.current;
    setHelpTab(null);
    requestAnimationFrame(() => {
      const target = helpOpener.current;
      (target?.isConnected && target.getClientRects().length ? target : fallback)?.focus({ preventScroll: true });
    });
  }
  function reveal() {
    rememberHelpOpener();
    updateBankAttempt(scope, attemptId, { revealed: true, elapsedMs: stopwatch.flush() });
    setHelpTab("solution");
  }
  function ask() {
    if (requireSignIn("tutor", "/question-bank")) return;
    rememberHelpOpener();
    if (tutor.view.status === "idle") tutor.open({ kind: "text", text: question.prompt }, "this practice question");
    setHelpTab("tutor");
  }
  const sidebarTutor: Tutor = { ...tutor, open(selection, label) {
    if (requireSignIn("tutor", "/question-bank")) return;
    rememberHelpOpener();
    tutor.open(selection, label);
    setHelpTab("tutor");
  } };
  const highlight = useCallback((announceEmpty = true) => {
    const selection = window.getSelection();
    const liveSelection = promptRef.current ? selectedBankPromptParts(promptRef.current, selection) : [];
    const selected = liveSelection.length ? liveSelection : pendingHighlightSelection.current;
    pendingHighlightSelection.current = [];
    const valid = selected.filter(value => bankPromptParts(question.prompt, [value]).some(part => part.type === "highlight" || part.highlighted));
    if (!valid.length) { if (announceEmpty) setHighlightNotice("Select words or an equation in the question first"); return false; }
    const existing = annotation?.highlights ?? [];
    saveBankAnnotation(scope, question.id, { highlights: [...new Set([...existing, ...valid])].slice(-50) });
    selection?.removeAllRanges();
    setHighlightNotice("");
    return true;
  }, [annotation?.highlights, question.id, question.prompt, scope]);
  useEffect(() => {
    if (!highlightMode) return;
    let selecting = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const cancelPending = () => { if (pending) clearTimeout(pending); };
    const start = () => { selecting = true; cancelPending(); };
    const finish = () => {
      selecting = false;
      cancelPending();
      // Wait for the browser to finish the native selection before saving it.
      pending = setTimeout(() => highlight(false), 0);
    };
    const changed = () => {
      cancelPending();
      // Covers touch selection handles and keyboard selection without saving
      // an incomplete range while the mouse is still dragging.
      if (!selecting) pending = setTimeout(() => highlight(false), 600);
    };
    const prompt = promptRef.current;
    prompt?.addEventListener("pointerdown", start);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    document.addEventListener("selectionchange", changed);
    return () => {
      cancelPending();
      prompt?.removeEventListener("pointerdown", start);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      document.removeEventListener("selectionchange", changed);
    };
  }, [highlightMode, highlight]);
  function toggleHighlight() {
    if ((window.getSelection()?.isCollapsed === false || pendingHighlightSelection.current.length > 0) && highlight()) { setHighlightMode(true); return; }
    setHighlightMode(value => !value);
    setHighlightNotice("");
  }
  function preserveHighlightSelection() {
    // Capture before a touch tap focuses the button and clears native selection.
    pendingHighlightSelection.current = promptRef.current
      ? selectedBankPromptParts(promptRef.current, window.getSelection()) : [];
  }
  function removeHighlight(value: string) {
    saveBankAnnotation(scope, question.id, { highlights: (annotation?.highlights ?? []).filter(mark => mark !== value) });
    setHighlightNotice("Highlight removed");
  }
  function loadSolution() {
    setCalculatorRows(question.solution.rows.map(r => ({ latex: r.latex, purpose: r.explanation })));
    setCalculatorRevision(v => v + 1); setShowCalculator(true);
    if (mobileHelp) closeHelp();
  }
  function exitPractice() {
    stopwatch.flush();
    const container = practiceRef.current?.parentElement;
    practiceRef.current?.close();
    onExit();
    // The catalog that launched practice is unmounted during the session.
    // Focus its heading once it returns instead of leaving focus on the body.
    requestAnimationFrame(() => {
      const heading = container?.querySelector<HTMLHeadingElement>("h1");
      if (!heading || !heading.isConnected) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.addEventListener("blur", () => heading.removeAttribute("tabindex"), { once: true });
    });
  }
  return <dialog ref={practiceRef} className={styles.practice} aria-labelledby={questionHeadingId}
    data-help-open={helpTab !== null} data-calculator-dock={showCalculator && !mobileHelp ? calculatorDock : undefined}
    style={{ ...(helpWidth === null ? {} : { "--bank-help-preferred-width": `${helpWidth}px` }), ...(calculatorWidth === null ? {} : { "--bank-calculator-preferred-width": `${calculatorWidth}px` }) } as CSSProperties}
    onCancel={event => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      if (helpTab) closeHelp();
      else exitPractice();
    }}
    onKeyDownCapture={event => {
      // Desmos already handles Escape to leave its full-screen view. Avoid
      // dismissing the entire practice dialog on that same key press.
      if (event.key === "Escape" && (event.target as HTMLElement).closest("dialog") === event.currentTarget
        && event.currentTarget.querySelector('[data-motion="fullscreen"][aria-pressed="true"]')) event.preventDefault();
    }}>
    <CalculatorVerificationProvider>
    {currentCheck?.correct && <div key={feedbackPulse?.id ?? "saved"} className={styles.correctGlow} data-flash={feedbackPulse?.correct || undefined} aria-hidden="true" data-bank-correct-glow />}
    <h1 ref={questionHeadingRef} id={questionHeadingId} tabIndex={-1} className={styles.srOnly}>Question {position} of {total}</h1>
    <div className={styles.practiceMain}>
    <header className={styles.practiceToolbar} inert={mobileHelp && helpTab !== null}>
      <div className={styles.navigation}>
        <button className={styles.exitButton} onClick={exitPractice} aria-label="Back to question bank"><ArrowLeft size={19} /></button>
        <div className={styles.setTitle}><strong>{skillTitle || "Math practice"}</strong><button className={styles.directions} onClick={() => setModal("directions")}><span>Directions</span><ChevronDown size={15} /></button></div>
      </div>
      <div className={styles.timer}>
        {timingEnabled ? timerHidden ? <button className={styles.restoreTimer} aria-label="Show stopwatch" title="Show stopwatch" onClick={() => setTimerHidden(false)}><Clock3 size={21} strokeWidth={1.7} /></button>
          : <><strong aria-label="Elapsed time">{timeLabel(stopwatch.elapsedMs)}{paused && <small>Paused</small>}</strong><div className={styles.timerControls}><button className={styles.pauseTimer} onClick={() => { stopwatch.flush(); setPaused(v => !v); }} aria-label={paused ? "Resume timer" : "Pause timer"}>{paused ? <Play size={15} /> : <Pause size={15} />}</button><button className={styles.hideTimer} onClick={() => setTimerHidden(true)}>Hide</button></div></>
          : <button className={styles.startTimer} onClick={() => { setLocalTiming(true); onStopwatchEnabledChange?.(true); setPaused(false); }}><Timer size={18} /><span>Start stopwatch</span></button>}
      </div>
      <div className={styles.tools}>
        <button className={styles.quietButton} aria-label="Calculator" aria-pressed={showCalculator} onClick={() => setShowCalculator(v => !v)}><CalculatorIcon size={18} /><span>Calculator</span></button>
        <button className={styles.quietButton} aria-label="SAT Math reference" onClick={() => setModal("reference")}><ReferenceIcon className={styles.formulaIcon} size={17} strokeWidth={1.4} /><span>Reference</span></button>
        <button className={styles.quietButton} onClick={() => setModal("notes")} aria-label="Notes"><NotesIcon size={18} /><span>Notes</span></button>
        <button className={styles.quietButton} aria-label="Highlight question text" aria-pressed={highlightMode} onPointerDown={preserveHighlightSelection} onMouseDown={e => e.preventDefault()} onClick={toggleHighlight}><HighlightIcon size={18} /><span>Highlight</span></button>
      </div>
    </header>
    <div className={styles.practiceWorkspace}>
    <div className={styles.practiceBody} inert={mobileHelp && helpTab !== null}>
      <article className={styles.question}>
        {(syncStatus === "sign-in-required" || syncStatus === "session-only") && <p className={styles.syncNote} role="status">{syncStatus === "session-only" ? "Device storage is unavailable. Keep this tab open to retain your session." : "Sign in again to sync your progress."}</p>}
        <div className={styles.questionTop}><span className={styles.questionNumber}>{position}</span><button className={styles.reviewButton} aria-pressed={annotation?.review ?? false} onClick={() => saveBankAnnotation(scope, question.id, { review: !annotation?.review })}><Bookmark size={17} fill={annotation?.review ? "currentColor" : "none"} />{annotation?.review ? "Marked for review" : "Mark for review"}</button>
          <span className={styles.difficulty}><DifficultyMeter difficulty={question.difficulty} /></span>
          {question.choices && <button className={styles.crossOutToggle} aria-pressed={crossOut} aria-label="Cross out answer choices" title="Cross out answer choices" onClick={() => setCrossOut(v => !v)}><span>ABC</span></button>}
        </div>
        <p ref={promptRef} className={styles.prompt} data-highlighting={highlightMode}><BankPrompt prompt={question.prompt} marks={annotation?.highlights ?? []} onRemove={removeHighlight} /></p>
        {(highlightMode || Boolean(annotation?.highlights.length) || highlightNotice) && <div className={promptStyles.tools}>
          {highlightMode && <><p>Select text to highlight it. Hover or tap a highlight to remove it.</p>
            <button className={promptStyles.action} onClick={() => setHighlightMode(false)}>Done</button></>}
          {Boolean(annotation?.highlights.length) && <button className={promptStyles.action} onClick={() => { saveBankAnnotation(scope, question.id, { highlights: [] }); setHighlightNotice("Highlights cleared"); }}>Clear highlights</button>}
          <span className={promptStyles.status} role="status">{highlightNotice}</span>
        </div>}
        <div ref={answerArea} className={styles.answerArea}>
        {question.choices ? <fieldset className={styles.choices} data-cross-out={crossOut}><legend className={styles.srOnly}>Choose an answer</legend>{question.choices.map((choice, index) => {
          const letter = String.fromCharCode(65 + index);
          const state = choiceState(choice);
          return <div className={styles.choiceRow} key={choice}>
            <div className={styles.choiceCard} data-state={state}>
            <label className={styles.choice} data-selected={answer === choice} data-state={state} data-eliminated={eliminated.includes(choice)}><input type="radio" name={`answer-${attemptId}`} value={choice} checked={answer === choice} onChange={() => setAnswer(choice)} /><span className={styles.choiceLetter}>{state ? <><span className={styles.srOnly}>{letter}</span>{state === "correct" ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}</> : letter}</span><span className={styles.choiceText}><MathText>{choice}</MathText></span>
              {state && <span className={styles.srOnly}>{state === "correct" ? "Correct answer" : "Incorrect"}</span>}</label>
            {currentCheck && answer === choice && <button type="button" className={styles.explainAnswer} onClick={reveal}>Explain</button>}
            </div>
            {crossOut && <button className={styles.eliminate} aria-label={`${eliminated.includes(choice) ? "Restore" : "Cross out"} choice ${letter}`} aria-pressed={eliminated.includes(choice)} onClick={() => toggleEliminated(choice)}>{eliminated.includes(choice) ? "Undo" : letter}</button>}
          </div>;
        })}</fieldset> : <div className={styles.numeric} data-state={currentCheck ? (currentCheck.correct ? "correct" : "incorrect") : undefined}>
          <label htmlFor={answerInputId} className={styles.answerLabel}>Your answer
            <span className={styles.resultLabel} role="status">{currentCheck ? (currentCheck.correct ? "Correct" : "Incorrect") : ""}</span>
          </label>
          <div className={styles.numericEntry}>
            <span className={styles.answerBadge} data-visible={Boolean(currentCheck)} aria-hidden="true">{currentCheck?.correct ? <Check size={19} /> : <X size={19} />}</span>
            <input id={answerInputId} value={answer} onChange={e => setAnswer(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && answer.trim()) check(); }} aria-invalid={currentCheck?.correct === false || undefined} inputMode="text" placeholder="Enter a number or fraction" autoComplete="off" aria-describedby={`${answerInputId}-hint`} />
            {currentCheck && <button type="button" className={styles.explainAnswer} onClick={reveal}>Explain</button>}
          </div>
          <div id={`${answerInputId}-hint`} className={styles.preview} data-checked={Boolean(currentCheck)} aria-hidden={Boolean(currentCheck)}>{preview !== null ? <><small>Answer preview</small><MathExpression latex={preview} /></> : <small>Fractions such as 3/2 are accepted</small>}</div>
        </div>}
        </div>
        <div className={styles.feedback} aria-live="polite">{notice || (currentCheck && question.choices ? <span data-correct={currentCheck.correct}>{currentCheck.correct ? "Correct" : "Incorrect"}</span> : null)}</div>

        
      </article>
    </div>

    </div>

    <footer className={styles.questionFoot} data-bank-practice-footer inert={mobileHelp && helpTab !== null}>
      <div className={styles.footerNavigation}>
      <button className={styles.stepButton} disabled={!onBack} onClick={() => { stopwatch.flush(); onBack?.(); }} aria-label="Previous question"><ArrowLeft size={17} /><span>Previous</span></button>
      <button ref={navTrigger} className={styles.navigatorButton} aria-expanded={navOpen} aria-controls={navOpen ? navId : undefined} disabled={!items?.length || !onJump} onClick={() => setNavOpen(v => !v)}>
        <span><span className={styles.navLabel}>Question </span>{position} of {total}</span>{items?.length && onJump ? <ChevronUp size={16} className={styles.navChevron} aria-hidden="true" /> : null}
      </button>
      </div>
      <div className={styles.helpers} aria-label="Question help">
        <button className={styles.quietButton} data-help="hint" onClick={() => setModal("hint")}><HintIcon size={21} /><span>Hint</span></button>
        <button ref={askButton} className={styles.quietButton} data-help="tutor" aria-expanded={helpTab === "tutor"} onClick={() => helpTab === "tutor" ? closeHelp() : ask()}><SolvePlotTutorIcon size={21} /><span>Ask AI</span></button>
        <button ref={solutionButton} className={styles.quietButton} data-help="solution" aria-expanded={showSolution} onClick={() => showSolution ? closeHelp() : reveal()}><SolutionIcon size={21} /><span>{showSolution ? "Hide solution" : "Solution"}</span></button>
      </div>
      <div className={styles.footerActions}>
        <button className={styles.primary} disabled={!answer.trim() || finished} onClick={check}>{finished ? <><Check size={17} /><span>Checked</span></> : "Check answer"}</button>
        <button className={styles.nextButton} onClick={() => { stopwatch.flush(); (onNext ?? exitPractice)(); }}>{onNext ? "Next" : "Finish"}<ArrowRight size={17} /></button>
      </div>
      {navOpen && items && onJump && <div ref={navPanel} id={navId} role="dialog" aria-label="Question navigator" className={styles.navigator}
        onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeNavigator(true); } }}>
        <header><strong>Questions in this set</strong><button className={styles.iconButton} onClick={() => closeNavigator(true)} aria-label="Close question navigator"><X size={18} /></button></header>
        <div className={styles.navLegend} aria-hidden="true">
          <span><MapPin size={14} /> Current</span><span><i data-status="new" /> Unanswered</span><span><i data-status="answered" /> Answered</span><span><i data-status="correct" /> Correct</span><span><i data-status="incorrect" /> Incorrect</span><span><Bookmark size={13} fill="currentColor" /> For review</span>
        </div>
        <ol className={styles.navGrid}>{items.map((item, index) => {
          const itemAttempt = item.attemptId ? progress.attempts[item.attemptId] : item.id === question.id ? attempt : undefined;
          const status = bankPracticeStatus(itemAttempt, item.id === question.id && answerEdited);
          const current = index + 1 === position;
          const marked = progress.annotations[item.id]?.review;
          const label = [`Question ${index + 1}`, current && "current", item.locked ? "sign in to open" : status === "new" ? "unanswered" : status === "answered" ? "answered, not checked" : `answered ${status === "correct" ? "correctly" : "incorrectly"}`, marked && "marked for review"].filter(Boolean).join(", ");
          return <li key={item.id}><button type="button" data-status={status} data-locked={item.locked} aria-current={current ? "step" : undefined} aria-label={label}
            onClick={() => { closeNavigator(); if (!current) { stopwatch.flush(); onJump(index); } }}>
            {current && <MapPin className={styles.navPin} size={14} aria-hidden="true" />}
            {index + 1}
            {marked && <Bookmark className={styles.navFlag} size={12} fill="currentColor" aria-hidden="true" />}
            {item.locked && <LockKeyhole className={styles.navFlag} size={11} aria-hidden="true" />}
          </button></li>;
        })}</ol>
      </div>}
    </footer>
    </div>
    {helpTab && <BankHelpPanel tab={helpTab} tutor={tutor} mobile={mobileHelp} onWidthChange={setHelpWidth}
      onTabChange={tab => tab === "solution" ? reveal() : ask()} onClose={closeHelp}>
        {showSolution && <section className={styles.solution} aria-label="Prewritten solution">
          <div className={styles.solutionHeader}>
            <span className={styles.eyebrow}>{question.solution.kind === "desmos" ? "SolvePlot Desmos solution" : "SolvePlot solution"}</span>
            {question.solution.rows.length > 0 && <button className={styles.quietButton} onClick={loadSolution}><CalculatorIcon size={16} /> Load calculator</button>}
          </div>
          <SolutionExplanation
            solution={solverSolution}
            techniqueSelector={<h2 className={styles.ideaTitle}>The idea</h2>}
            tutorSource={{ kind: "bank", questionId: question.id }}
            tutorController={sidebarTutor}
            inlineTutor={false}
            saveControl={null}
            practiceControl={null}
            onShowCalculator={loadSolution}
          />
        </section>}
    </BankHelpPanel>}
    <BankCalculatorPanel open={showCalculator && !(mobileHelp && helpTab !== null)} onClose={() => setShowCalculator(false)}
      dock={calculatorDock} onDockChange={dock => { setCalculatorDock(dock); if (dock) setHelpTab(null); }} onDockWidthChange={setCalculatorWidth}>
      <DesmosCalculator loadingFallback={<BankCalculatorSkeleton />} expressions={calculatorRows} bounds={calculatorRows.length ? question.solution.graphBounds ?? null : null} revision={calculatorRevision} initialExpressionsOpen openExpressionsOnLoad bare stateKey={`bank:${scope}:${attemptId}`} />
    </BankCalculatorPanel>
    {modal === "directions" && <Modal title="Practice directions" onClose={() => setModal(null)}><p>Choose an answer or enter a number, then select <strong>Check answer</strong>. You can retry each question, mark it for review, or open its prewritten solution at any time.</p><p>Use the calculator, reference sheet, notes, and highlighter as you work. Practice is untimed unless you start the optional stopwatch. It measures active practice time and pauses while you read a hint or solution. Answers checked after opening a solution do not count as correct first-try answers.</p><button className={styles.primary} onClick={() => setModal(null)}>Got it</button></Modal>}
    {modal === "notes" && <Modal title="Your notes" onClose={() => setModal(null)}><p className={styles.muted}>Notes for this question</p><textarea className={styles.notes} aria-label="Notes for this question" maxLength={4000} value={annotation?.note ?? ""} onChange={e => saveBankAnnotation(scope, question.id, { note: e.target.value })} placeholder="Write a reminder, a method to try, or a question…" /><button className={styles.primary} onClick={() => setModal(null)}>Done</button></Modal>}
    {modal === "hint" && <Modal title="A hint" onClose={() => setModal(null)}><p><MathText>{question.hint}</MathText></p><button className={styles.primary} onClick={() => setModal(null)}>Keep practicing</button></Modal>}
    {modal === "reference" && <Modal title="SAT Math reference" onClose={() => setModal(null)}><p>Common formulas provided on the SAT</p><div className={styles.formulas}>{[
      ["Circle", "A=\\pi r^2,\\quad C=2\\pi r"], ["Rectangle", "A=lw"], ["Triangle", "A=\\frac12 bh"], ["Right triangle", "a^2+b^2=c^2"], ["Rectangular prism", "V=lwh"], ["Cylinder", "V=\\pi r^2h"], ["Sphere", "V=\\frac43\\pi r^3"], ["Cone", "V=\\frac13\\pi r^2h"], ["Pyramid", "V=\\frac13 lwh"], ["30°–60°–90° triangle", "x,\\ x\\sqrt3,\\ 2x"], ["45°–45°–90° triangle", "x,\\ x,\\ x\\sqrt2"],
    ].map(([name, formula]) => <div key={name}><strong>{name}</strong><MathExpression latex={formula} /></div>)}</div><p>A circle has 360° or 2π radians. A triangle’s angles add to 180°.</p><a className={styles.quietButton} href="https://satsuite.collegeboard.org/media/pdf/english-sat-test-directions-bb.pdf" target="_blank" rel="noreferrer">Open College Board’s official reference <ExternalLink size={16} /></a><small className={styles.referenceNote}>Formulas are typeset here for convenience. The linked College Board document contains the official reference, including diagrams.</small></Modal>}
    </CalculatorVerificationProvider>
  </dialog>;
}
