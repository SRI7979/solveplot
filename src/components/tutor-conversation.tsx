"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowUp, Check, ChevronRight, Copy, CornerUpLeft, History, Plus, RotateCcw, Square } from "lucide-react";
import { useGuestAuth } from "./guest-auth-provider";
import { TutorInput, TutorNotice, useTutorAvailability } from "./tutor-availability";
import type { Tutor } from "./tutor-panel";
import { SolvePlotTutorIcon } from "./product-icons";
import MathExpression from "./math-expression";
import MathText from "./math-text";
import styles from "./tutor-conversation.module.css";

type Ready = Extract<Tutor["view"], { status: "ready" }>;
const STARTERS = ["How can I solve this with Desmos?", "What’s the best strategy for this?", "Explain this step by step"];
const ROW_STARTERS = ["Where does this expression come from?", "What should I enter in Desmos?", "How do I read the result?"];
const FOLLOW_UPS = ["Explain this in simpler terms", "What should I look for in Desmos?", "What common mistake should I avoid?"];

function CopyButton({ text, label = "Copy response" }: { text: string; label?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timeout = setTimeout(() => setStatus("idle"), 2200);
    return () => clearTimeout(timeout);
  }, [status]);
  return <span className={styles.copyControl}>
    <button type="button" className={styles.iconButton} aria-label={status === "copied" ? "Copied" : label} title={label}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setStatus("copied"); }
        catch { setStatus("failed"); }
      }}>
      {status === "copied" ? <Check size={18} /> : <Copy size={18} />}
    </button>
    <span className={status === "failed" ? styles.copyError : styles.srOnly} role="status">
      {status === "failed" ? "Couldn’t copy. Select the text to copy it." : status === "copied" ? "Copied to clipboard" : ""}
    </span>
  </span>;
}

/** Question history shares the same account records as the main Tutor. */
export default function TutorConversation({ tutor, footer }: { tutor: Tutor; footer?: ReactNode }) {
  const { view } = tutor;
  const { lock } = useTutorAvailability();
  const id = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const messages = useRef<HTMLDivElement>(null);
  const historyRegion = useRef<HTMLDivElement>(null);
  const historyTrigger = useRef<HTMLButtonElement>(null);
  const [question, setQuestion] = useState(view.status === "draft" || view.status === "error" ? view.ask.question ?? "" : "");
  const { isGuest } = useGuestAuth();
  const [synced, setSynced] = useState<Ready[]>();
  const [notice, setNotice] = useState("");
  const [fetching, setFetching] = useState(false);
  const [saved, setSaved] = useState<Ready[]>([]);
  const [past, setPast] = useState<Ready | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const busy = view.status === "loading";
  const shown = past ?? view;
  const local = view.status === "ready" && !saved.some(item => item.answer === view.answer)
    ? [...saved, view] : saved;
  const entries = synced ?? local;

  async function toggleHistory() {
    setHistoryOpen(!historyOpen);
    if (historyOpen || !tutor.source || isGuest || fetching) return;
    setFetching(true);
    try {
      const response = await fetch("/api/tutor/chats/question", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tutor.source),
      });
      if (!response.ok) throw new Error();
      const data: Ready[] = await response.json();
      setSynced([...data.reverse(), ...local.filter(item => item.answer.unsynced)]);
    } catch {
      setSynced(undefined);
      setNotice("History couldn't sync. Reopen it to try again.");
    } finally {
      setFetching(false);
    }
  }

  useEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(160, Math.max(36, element.scrollHeight))}px`;
  }, [question]);
  useEffect(() => {
    if (busy) messages.current?.scrollTo({ top: 0 });
  }, [busy]);
  useEffect(() => {
    if (!historyOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !historyRegion.current?.contains(event.target)) setHistoryOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [historyOpen]);

  if (view.status === "idle" || shown.status === "idle") return null;
  const isRow = view.ask.selection.kind === "row";
  const remember = () => {
    if (view.status === "ready") setSaved(items => items.some(item => item.answer === view.answer) ? items : [...items, view].slice(-20));
  };
  const suggest = (value: string) => { setQuestion(value); input.current?.focus({ preventScroll: true }); };
  const submit = () => {
    if (busy || lock || !question.trim()) return;
    remember(); setPast(null); setHistoryOpen(false);
    tutor.submit(question); setQuestion("");
  };

  return <div className={styles.conversation} data-tutor-conversation data-tutor-panel data-testid="tutor-panel">
    {notice && <TutorNotice close={() => setNotice("")}>{notice}</TutorNotice>}
    <div ref={historyRegion} className={styles.toolbar} onKeyDown={event => {
      if (event.key === "Escape" && historyOpen) {
        event.preventDefault(); event.stopPropagation(); setHistoryOpen(false); historyTrigger.current?.focus();
      }
    }}>
      <button ref={historyTrigger} type="button" className={styles.toolbarButton} disabled={busy}
        aria-expanded={historyOpen} aria-controls={`${id}-history`} onClick={toggleHistory}>
        <History size={19} aria-hidden="true" />History
      </button>
      <button type="button" className={styles.toolbarButton} onClick={() => {
        remember(); setPast(null); setHistoryOpen(false); setQuestion("");
        tutor.open(view.ask.selection, view.ask.label); input.current?.focus({ preventScroll: true });
      }}><Plus size={19} aria-hidden="true" />New</button>
      {historyOpen && <div id={`${id}-history`} className={styles.history} role="region" aria-label="Question history">
        <p>Recent answers for this question</p>
        {fetching ? <p className={styles.historyEmpty}>Loading answers…</p> : entries.length ? [...entries].reverse().map((item, index) => <button type="button" key={index}
          onClick={() => { setPast(item); setHistoryOpen(false); messages.current?.scrollTo({ top: 0 }); historyTrigger.current?.focus(); }}>
          <span className={styles.historyIcon}><History size={17} aria-hidden="true" /></span><span className={styles.historyLabel}>{item.ask.question || item.answer.title}</span><ChevronRight size={16} aria-hidden="true" />
        </button>) : <p className={styles.historyEmpty}>Your answers for this question will appear here.</p>}
      </div>}
    </div>

    <div ref={messages} className={styles.messages}>
      {shown.status === "draft" ? <div className={styles.welcome}>
        <span className={styles.welcomeMark}><SolvePlotTutorIcon size={42} /></span>
        <h2>{lock ? "SolvePlot Tutor" : "What would you like to ask?"}</h2>
        {isRow && <p>Ask about calculator line {view.ask.selection.kind === "row" ? view.ask.selection.row : ""}.</p>}
        {!lock && <div className={styles.starters}>
          {(isRow ? ROW_STARTERS : STARTERS).map(suggestion => <button type="button" key={suggestion} onClick={() => suggest(suggestion)}>
            <span>{suggestion}</span><ChevronRight size={17} aria-hidden="true" />
          </button>)}
        </div>}
      </div> : <div className={styles.exchange}>
        <div className={styles.userMessage}>{shown.ask.question || "Explain this step by step"}</div>
        <article className={styles.answer} aria-label="SolvePlot response" aria-busy={busy}>
          {shown.status === "loading" ? <div role="status" className={styles.thinking}>
            <SolvePlotTutorIcon size={22} /><span>Thinking it through<span className={styles.dots} aria-hidden="true"><i /><i /><i /></span></span>
          </div> : <>
            <div className={styles.author}><SolvePlotTutorIcon size={22} /><span>SolvePlot</span></div>
            {shown.status === "error" ? <TutorNotice
              close={() => { suggest(shown.ask.question ?? ""); tutor.edit(true); }}
              retry={lock ? undefined : tutor.retry}
            >{shown.message}</TutorNotice> : shown.status === "stopped" ? <div className={styles.errorActions}>
              <p role="status">Response stopped</p><button type="button" disabled={!!lock} onClick={tutor.retry}>Try again</button>
            </div> : <>
              <div className={styles.response}>
                <h3>{shown.answer.title}</h3>
                <p><MathText>{shown.answer.meaning}</MathText></p>
                <p><MathText>{shown.answer.whyHere}</MathText></p>
                {shown.answer.example && <>
                  <p><MathText>{shown.answer.example.description}</MathText></p>
                  {shown.answer.example.rows.length > 0 && <div className={styles.calculatorExample}>
                    <div className={styles.exampleHeader}><span>In Desmos</span><CopyButton label="Copy example expressions" text={shown.answer.example.rows.join("\n")} /></div>
                    {shown.answer.example.rows.map((row, index) => <div key={index} className={styles.equation}>
                      <span className={styles.lineNumber} aria-hidden="true">{index + 1}</span><div><MathExpression latex={row} /></div>
                    </div>)}
                  </div>}
                </>}
              </div>
              <ResponseActions text={[shown.answer.title, shown.answer.meaning, shown.answer.whyHere, shown.answer.example?.description, ...(shown.answer.example?.rows ?? [])].filter(Boolean).join("\n\n")}
                onRetry={past || lock ? undefined : () => { remember(); tutor.submit(shown.ask.question ?? ""); }}
                onSuggest={lock ? undefined : suggest} />
              {!past && footer && <div className={styles.practice}>{footer}</div>}
            </>}
          </>}
        </article>
      </div>}
    </div>

    <div className={styles.frame}><TutorInput lock={busy ? null : lock}><form className={styles.composer} data-textbox="multiline" onSubmit={event => { event.preventDefault(); submit(); }}>
      <label htmlFor={`${id}-input`} className={styles.srOnly}>Ask SolvePlot a question</label>
      <textarea disabled={!!lock} id={`${id}-input`} ref={input} rows={1} maxLength={500} value={question} placeholder="Ask a question…"
        onChange={event => setQuestion(event.target.value)} onKeyDown={event => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault(); event.currentTarget.form?.requestSubmit();
          }
        }} />
      <div className={styles.composerBottom}>
        <button type={busy ? "button" : "submit"} className={styles.send} data-tutor-send
          onClick={busy ? tutor.stop : undefined} disabled={!busy && !question.trim()} aria-label={busy ? "Stop response" : "Send question"}>
          {busy ? <Square size={17} fill="currentColor" aria-hidden="true" /> : <ArrowUp size={24} strokeWidth={2.5} aria-hidden="true" />}
        </button>
      </div>
    </form></TutorInput></div>
  </div>;
}

export function ResponseActions({ text, onRetry, onSuggest, suggestions = FOLLOW_UPS }: {
  text: string;
  onRetry?: () => void;
  onSuggest?: (question: string) => void;
  suggestions?: string[];
}) {
  return <>
    <div className={styles.responseActions}>
      <CopyButton text={text} />
      {onRetry && <button type="button" className={styles.iconButton} aria-label="Regenerate response" title="Regenerate response"
        onClick={onRetry}><RotateCcw size={18} /></button>}
    </div>
    {onSuggest && <div className={styles.followUps} aria-label="Suggested questions">
      {suggestions.map(suggestion => <button type="button" key={suggestion} onClick={() => onSuggest(suggestion)}>
        <span>{suggestion}</span><CornerUpLeft size={19} aria-hidden="true" />
      </button>)}
    </div>}
  </>;
}
