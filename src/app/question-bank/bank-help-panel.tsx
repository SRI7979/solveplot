"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUp, ChevronRight, X } from "lucide-react";
import { SolutionIcon } from "./bank-icons";
import { TutorIcon, type Tutor } from "@/components/tutor-panel";
import MathText from "@/components/math-text";
import MathExpression from "@/components/math-expression";
import { splitMathText } from "@/lib/math-text";
import styles from "./bank-help-panel.module.css";

export type BankHelpTab = "tutor" | "solution";

/** Both help views share a dock; switching tabs preserves the current question. */
export default function BankHelpPanel({ tab, tutor, mobile, onWidthChange, onTabChange, onClose, children }: {
  tab: BankHelpTab; tutor: Tutor; mobile: boolean;
  onWidthChange: (width: number | null) => void;
  onTabChange: (tab: BankHelpTab) => void; onClose: () => void; children: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; width: number } | null>(null);
  const [resizing, setResizing] = useState(false);
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(() => typeof window === "undefined" ? 1440 : window.innerWidth);
  const minimumWidth = 320;
  const maximumWidth = Math.max(minimumWidth, Math.min(900, viewportWidth - 420));
  const resize = (width: number) => onWidthChange(Math.round(Math.max(minimumWidth, Math.min(maximumWidth, width))));
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setMeasuredWidth(Math.round(element.getBoundingClientRect().width)));
    observer.observe(element);
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => { observer.disconnect(); window.removeEventListener("resize", onResize); };
  }, []);
  useEffect(() => {
    tabs.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);
  // Also move focus when a contextual Ask AI button changes the active tab.
  useEffect(() => {
    if (panel.current?.querySelector('[hidden]')?.contains(document.activeElement)) {
      tabs.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }, [tab]);
  const selection = tutor.view.status === "idle" ? null : tutor.view.ask.selection;
  const selectionKey = selection?.kind === "row" ? `row:${selection.row}` : `text:${selection?.text ?? ""}`;
  return <aside ref={panel} id={`${id}-help`} className={styles.panel} role={mobile ? "dialog" : "complementary"}
    aria-modal={mobile || undefined} aria-label="Question help" data-bank-help-panel data-resizing={resizing}
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      if (event.key !== "Tab" || !mobile) return;
      const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, a[href], [tabindex="0"]') ?? [])
        .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
    {!mobile && <div className={styles.resizeHandle} role="separator" tabIndex={0}
      aria-label="Resize question help" aria-orientation="vertical" aria-controls={`${id}-help`}
      aria-valuemin={minimumWidth} aria-valuemax={maximumWidth} aria-valuenow={measuredWidth || undefined}
      aria-valuetext={`${measuredWidth} pixels wide`} aria-describedby={`${id}-resize-hint`}
      title="Drag to resize. Double-click to reset."
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointerId: event.pointerId, startX: event.clientX, width: panel.current?.getBoundingClientRect().width ?? measuredWidth };
        setResizing(true);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (current?.pointerId === event.pointerId) resize(current.width + current.startX - event.clientX);
      }}
      onPointerUp={event => {
        if (drag.current?.pointerId !== event.pointerId) return;
        drag.current = null; setResizing(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onLostPointerCapture={() => { drag.current = null; setResizing(false); }}
      onDoubleClick={() => onWidthChange(null)}
      onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const step = event.shiftKey ? 64 : 24;
        const width = panel.current?.getBoundingClientRect().width ?? measuredWidth;
        resize(event.key === "Home" ? minimumWidth : event.key === "End" ? maximumWidth : width + (event.key === "ArrowLeft" ? step : -step));
      }} />}
    <span id={`${id}-resize-hint`} className={styles.srOnly}>Drag the border or use Left and Right arrow keys to resize. Home sets the narrowest width; End sets the widest.</span>
    <header className={styles.header}>
      <span className={styles.brand}><span className={styles.brandMark}><TutorIcon /></span>SolvePlot</span>
      <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close question help"><X size={19} /></button>
    </header>
    <div ref={tabs} className={styles.tabs} role="tablist" aria-label="Question help views" onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? "tutor" : event.key === "End" ? "solution" : tab === "tutor" ? "solution" : "tutor";
      onTabChange(next);
      tabs.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
    }}>
      {(["tutor", "solution"] as const).map(value => <button key={value} type="button" role="tab" data-tab={value}
        id={`${id}-${value}-tab`} aria-controls={`${id}-${value}`} aria-selected={tab === value} tabIndex={tab === value ? 0 : -1}
        onClick={() => onTabChange(value)}>{value === "tutor" ? <TutorIcon /> : <SolutionIcon size={17} />}{value === "tutor" ? "Ask AI" : "Solution"}</button>)}
    </div>
    <div id={`${id}-tutor`} role="tabpanel" aria-labelledby={`${id}-tutor-tab`} hidden={tab !== "tutor"} className={styles.tutorTab}>
      <BankTutorConversation key={selectionKey} tutor={tutor} />
    </div>
    <div id={`${id}-solution`} role="tabpanel" aria-labelledby={`${id}-solution-tab`} tabIndex={0} hidden={tab !== "solution"} className={styles.solutionTab}>
      {children}
    </div>
  </aside>;
}

const SUGGESTIONS = ["How can I solve this with Desmos?", "What’s the best strategy for this?", "Explain this step by step."];

/** Animate received text without splitting formulas or delaying the accessible answer. */
function TutorCopy({ children }: { children: string }) {
  let word = 0;
  return <>{splitMathText(children).flatMap((part, partIndex) => part.type === "math"
    ? [<span className={styles.typedWord} key={`math-${partIndex}`} style={{ "--reveal-delay": `${Math.min(word++ * 12, 600)}ms` } as CSSProperties}><MathExpression latex={part.value} /></span>]
    : part.value.split(/(\s+)/).map((text, index) => /^\s*$/.test(text) ? text :
      <span key={`${partIndex}-${index}`} className={styles.typedWord} style={{ "--reveal-delay": `${Math.min(word++ * 12, 600)}ms` } as CSSProperties}>{text}</span>))}</>;
}

function BankTutorConversation({ tutor }: { tutor: Tutor }) {
  const { view } = tutor;
  const [question, setQuestion] = useState(view.status === "draft" || view.status === "error" ? view.ask.question ?? "" : "");
  const input = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const busy = view.status === "loading";
  useEffect(() => { answer.current?.scrollIntoView({ block: "nearest" }); }, [view.status]);
  useEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(144, Math.max(26, element.scrollHeight - 18))}px`;
  }, [question]);
  if (view.status === "idle") return null;
  const isRow = view.ask.selection.kind === "row";
  return <div className={styles.conversation} data-tutor-panel data-testid="tutor-panel">
    <div className={styles.messages} aria-live="polite" aria-busy={busy}>
      {view.status === "draft" ? <div className={styles.welcome}>
        <span className={styles.welcomeMark}><TutorIcon /></span>
        <h2>How can I help?</h2>
        <p>{isRow ? `Let’s work through calculator line ${view.ask.selection.kind === "row" ? view.ask.selection.row : ""}.` : "Ask about this question, or choose a place to start."}</p>
        <div className={styles.suggestions}>
          {(isRow ? ["Where does this expression come from?", "What should I enter in Desmos?", "How do I read the result?"] : SUGGESTIONS).map(suggestion =>
            <button type="button" key={suggestion} onClick={() => { setQuestion(suggestion); input.current?.focus(); }}>
              <span>{suggestion}</span><ChevronRight size={16} aria-hidden="true" />
            </button>)}
        </div>
      </div> : <div className={styles.exchange}>
        {view.ask.question && <p className={styles.userMessage}>{view.ask.question}</p>}
        <div ref={answer} className={styles.answer}>
          {!busy && <span className={styles.answerAuthor}><TutorIcon /> SolvePlot</span>}
          {busy ? <div role="status" className={styles.thinking}><span className={styles.thinkingMark}><TutorIcon /></span><span>Thinking it through<span className={styles.thinkingDots} aria-hidden="true"><i /><i /><i /></span></span></div>
            : view.status === "error" ? <div className={styles.error} role="alert"><p>{view.message}</p><div className={styles.errorActions}>
              <button type="button" onClick={() => { setQuestion(view.ask.question ?? ""); tutor.edit(true); }}>Edit question</button>
              <button type="button" onClick={tutor.retry}>Try again</button>
            </div></div>
            : <div className={styles.response} key={view.ask.question}><h3>{view.answer.title}</h3><p><TutorCopy>{view.answer.meaning}</TutorCopy></p>
              <h4>Why it’s used here</h4><p><MathText>{view.answer.whyHere}</MathText></p>
              {view.answer.example && <><h4>Example</h4><p><MathText>{view.answer.example.description}</MathText></p>
                {view.answer.example.rows.map((row, index) => <div key={index} className={styles.equation}><MathExpression latex={row} /></div>)}</>}
            </div>}
        </div>
      </div>}
    </div>
    {isRow && <p className={styles.context}>About {view.ask.label}</p>}
    <form className={styles.composer} onSubmit={event => {
      event.preventDefault();
      if (!question.trim() || (view.status !== "draft" && view.status !== "ready")) return;
      tutor.submit(question); setQuestion("");
    }}>
      <label className={styles.srOnly} htmlFor={inputId}>Ask SolvePlot a question</label>
      <textarea ref={input} id={inputId} rows={1} maxLength={500} value={question}
        placeholder={view.status === "ready" ? "Ask another question…" : "Ask a question…"}
        disabled={busy || view.status === "error"}
        onChange={event => setQuestion(event.target.value)} onKeyDown={event => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault(); event.currentTarget.form?.requestSubmit();
          }
        }} />
      <button type="submit" className={styles.send} disabled={!question.trim() || busy || view.status === "error"} aria-label="Send question"><ArrowUp size={20} /></button>
    </form>
  </div>;
}
