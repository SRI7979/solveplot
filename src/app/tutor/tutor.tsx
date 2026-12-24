"use client";
import {blockUsage, blockFeature} from "@/components/preview-actions";
import { countSample, usePreview } from "@/components/plan-simulation";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStudyData } from "@/components/study/use-study-data";
import PassageTable from "@/components/study/reading-table";
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChartNoAxesCombined,
  FunctionSquare,
  Percent,
  PenLine,
  BookOpen,
  ChevronRight, SquarePen,

  History,
  Trash2,
  MessageCircle,
  X,
} from "lucide-react";
import { englishQuestions } from "@/content/english";
import { vocabulary } from "@/content/vocabulary";
import { GuestSignInButton, useGuestAuth } from "@/components/guest-auth-provider";
import s from "@/components/study/study.module.css";
import { ResponseActions } from "@/components/tutor-conversation";
import { SolvePlotTutorIcon } from "@/components/product-icons";
import MathText from "@/components/math-text";
import chatStyles from "@/components/tutor-conversation.module.css";
import StudySky from "@/components/cloud/study-sky";
import t from "./tutor.module.css";
import { Art } from "../plans/art";

type Turn = { question: string; title: string; answer?: string; explanation: string };
type Chat = { id: string; english?: string; turns: Turn[] };
const examples: Turn[] = [
  {
    question: "How do I solve 3x + 8 = 29 in Desmos?",
    title: "Find the intersection",
    explanation:
      "Enter y = 3x + 8 and y = 29 on separate lines. Select their crossing at (7, 29). The x-coordinate is 7, and 3 × 7 + 8 = 29.",
  },
  {
    question: "Can a comma join two complete sentences?",
    title: "Sentence boundaries",
    explanation:
      "A comma by itself creates a comma splice. Use a period, a semicolon or a comma plus a coordinating conjunction. For example, “Rain fell, but the game continued.”",
  },
  {
    question: "How do I find a 15% discount on $80?",
    title: "Percent change",
    explanation:
      "The discount is 0.15 × 80 = $12. Subtract $12 from $80 to get $68. In Desmos, enter 80(1−0.15) to calculate the sale price directly.",
  },
  {
    question: "How do I choose between however and therefore?",
    title: "Transitions",
    explanation:
      "Use however for a contrast, as in “The road was icy. However, we arrived on time.” Use therefore for a result, as in “The road was icy. Therefore, we drove slowly.”",
  },
  {
    question: "How can I check the slope of a line?",
    title: "Read the change in y",
    explanation:
      "Subtract the first y value from the second and divide by the change in x in the same order. From (2, 3) to (5, 9), the slope is (9 − 3) ÷ (5 − 2) = 2.",
  },
];
function lookup(question: string) {
  const example = examples.find((item) => item.question === question);
  if (example) return example;
  const word = vocabulary.find(([term]) => new RegExp("\\b" + term + "\\b", "i").test(question));
  if (
    word &&
    (question.toLowerCase() === word[0] || /define|definition|meaning|mean\?|what does/i.test(question))
  ) {
    return {
      question,
      title: "Words in context",
      explanation: word[0] + " (" + word[1] + ") means " + word[2] + ".\n\n" + word[3],
    };
  }
}
export default function StudyTutor({
  english: initialId,
  prompt = "",
  signedIn,
  scope,
}: {
  english?: string;
  prompt?: string;
  signedIn: boolean;
  scope: string;
}) {
  const [recent, save] = useStudyData<Chat[]>(scope, "tutor-chats", []);
  const [active, setActive] = useState("");
  const [english, setEnglish] = useState(initialId);
  const [historyOpen, showHistory] = useState(false);
  const historyPanel = useRef<HTMLDivElement>(null);
  const historyToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!historyOpen) return;
    function outside(event: PointerEvent) {
      if (!historyPanel.current?.contains(event.target as Node)) showHistory(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        showHistory(false);
        historyToggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [historyOpen]);
  const [removing, remove] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const reading = englishQuestions.find((q) => q.id === english);
  const [turns, setTurns] = useState<Turn[]>(() =>
    reading
      ? [
          {
            question: reading.prompt,
            title: reading.title,
            explanation: "Answer " + "ABCD"[reading.correct] + ". " + reading.explanation,
          },
        ]
      : [],
  );
  const preview = usePreview();
  const [advanced, toggleAdvanced] = useState(false);
  const [draft, edit] = useState(prompt);
  const { requestSignIn } = useGuestAuth();
  const tutorPath = reading ? "/tutor?english=" + reading.id : "/tutor";
  const [error, report] = useState("");
  const [pending, setPending] = useState("");
  const [retrying, setRetrying] = useState(false);
  const busy = Boolean(pending);
  function append(answer: Turn, replace = false) {
    const id = active || crypto.randomUUID();
    const next = [...(replace ? turns.slice(0, -1) : turns), answer];
    setActive(id);
    setTurns(next);
    save((chats) => [{ id, english, turns: next }, ...chats.filter((c) => c.id !== id)].slice(0, 30));
  }
  function openChat(chat?: Chat) {
    if (busy) return;
    setActive(chat?.id ?? "");
    setEnglish(chat?.english);
    setTurns(chat?.turns ?? []);
    showHistory(false);
    remove("");
    report("");
    edit("");
    if (initialId || prompt) window.history.replaceState(null, "", "/tutor");
    requestAnimationFrame(() => input.current?.focus());
  }
  const log = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = active || busy || error ? log.current.scrollHeight : 0;
  }, [turns, active, busy, error]);
  useEffect(() => {
    if (input.current && !busy && turns.length && active && window.matchMedia("(pointer: fine)").matches) input.current.focus({ preventScroll: true });
  }, [busy, turns.length, active]);
  async function send(question: string, retry = false) {
    question = question.trim();
    if (!question || busy) return;
    report("");
    const metric = preview && advanced ? "advanced" : "replies";
    if (blockUsage(metric)) return;
    const ready = !retry && lookup(question);
    if (ready) {
      countSample(metric);
      append(ready);
      edit("");
      return;
    }
    if (!signedIn) {
      requestSignIn("tutor", tutorPath);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(question);
    setRetrying(retry);
    try {
      const context = reading
        ? [
            reading.passage,
            reading.table ? JSON.stringify(reading.table) : "",
            reading.prompt,
            ...reading.choices,
          ].join("\n")
        : "";
      const previous = [
        context,
        ...(retry ? turns.slice(0, -1) : turns).slice(-2).map((turn) => [turn.question, turn.answer, turn.explanation].join("\n")),
      ]
        .join("\n")
        .slice(0, 4000);
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Tutor-Mode":metric },
        body: JSON.stringify({ mode: "study", question, previous }),
        signal: controller.signal,
      });
      if (response.status === 401) {
        requestSignIn("tutor", tutorPath);
        return;
      }
      const answer = await response.json();
      if (!response.ok) {
        report(answer.error || "Could not get an answer. Please try again.");
        return;
      }
      if (!controller.signal.aborted)
        append({ question, title: answer.title, answer: answer.meaning, explanation: answer.whyHere }, retry);
      if (process.env.NODE_ENV === "development" && !controller.signal.aborted) countSample(metric);
      if (!retry) edit("");
    } catch {
      if (!controller.signal.aborted) report("The tutor couldn’t connect. Try again in a moment.");
    } finally {
      setPending("");
      setRetrying(false);
    }
  }

  const empty = turns.length === 0;
  const prompts = [
    [FunctionSquare, "Solve", "a linear equation in Desmos"],
    [PenLine, "Explain", "how to join two sentences"],
    [Percent, "Calculate", "a percentage discount"],
    [BookOpen, "Compare", "however and therefore"],
    [ChartNoAxesCombined, "Check", "the slope of a line"],
  ] as const;
  function insert(symbol: string) {
    const field = input.current;
    if (!field) return;
    const start = field.selectionStart;
    const next = draft.slice(0, start) + symbol + draft.slice(field.selectionEnd);
    if (next.length > field.maxLength) return;
    edit(next);
    field.focus();
    requestAnimationFrame(() => field.setSelectionRange(start + symbol.length, start + symbol.length));
  }
  const composer = (
    <form
      className={t.editor}
      onSubmit={(event) => {
        event.preventDefault();
        void send(draft);
      }}
    >
      <textarea
        aria-label="Ask SolvePlot Tutor"
        ref={input}
        rows={1}
        readOnly={busy}
        placeholder={busy ? "Answering…" : empty ? "Ask about math, reading, or writing…" : "Ask a follow-up…"}
        maxLength={2000}
        value={busy && !retrying ? "" : draft}
        onChange={(event) => edit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void send(draft);
          }
        }}
      />
      <div className={t.tools}>
        {preview && (
          <button type="button" disabled={busy} aria-pressed={advanced} className={t.advanced}
            title={advanced ? "Switch to standard Tutor" : "Use advanced Tutor"}
            onClick={() => { if (advanced || !blockFeature("advanced")) toggleAdvanced(!advanced); }}>
            <Art kind="plus" /> Advanced
            {advanced && <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          </button>
        )}
        <div className={t.symbols} role="group" aria-label="Insert math symbols">
          {["²", "√", "π", "÷", "≤", "≥"].map(symbol => (
            <button key={symbol} type="button" disabled={busy} onClick={() => insert(symbol)} aria-label={"Insert " + symbol}>{symbol}</button>
          ))}
        </div>
        <button
          type="submit"
          className={t.send}
          data-tutor-send=""
          disabled={!draft.trim() || busy}
          aria-label="Send question"
        >
          <ArrowUp size={21} />
        </button>
      </div>
    </form>
  );
  const feedback = error && <p role="alert">{error}</p>;
  return (
    <div className={s.page + " " + t.shell}>
      <div className={t.sky} data-chat={!empty || busy} aria-hidden="true">
        <StudySky scene="tutor" />
        <StudySky scene="tutor" />
      </div>
      <header className={t.bar}>
        <strong>SolvePlot Tutor</strong>
        <div ref={historyPanel}>
          <button ref={historyToggle} onClick={() => { remove(""); showHistory(!historyOpen); }} aria-label="Chat history" aria-controls="tutor-history" aria-expanded={historyOpen}>
            <History size={18} /><span>History</span>
          </button>
          <aside className={t.history} aria-label="Chat history" id="tutor-history" hidden={!historyOpen}>
            <h2>Recent chats</h2>
            {recent.length === 0 && <p>No conversations yet</p>}
            {recent.map((chat) => (
              <div key={chat.id} className={t.thread} data-active={active === chat.id}>
                {removing === chat.id ? (
                  <>
                    <button
                      className={t.remove}
                      disabled={busy}
                      onClick={() => {
                        save((all) => all.filter((c) => c.id !== chat.id));
                        remove("");
                        if (active === chat.id) openChat();
                      }}
                    >
                      Delete chat
                    </button>
                    <button aria-label="Cancel" onClick={() => remove("")}>
                      <X size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button disabled={busy} title={chat.turns[0].question} onClick={() => openChat(chat)}>
                      <MessageCircle size={15} />
                      <span>{chat.turns[0].question}</span>
                    </button>
                    <button
                      className={t.trash}
                      disabled={busy}
                      aria-label={"Delete " + chat.turns[0].question}
                      onClick={() => remove(chat.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            ))}
            <small>Last 30 chats on this browser</small>
          </aside>
        </div>
        <button disabled={busy} onClick={() => openChat()} aria-label="New chat">
          <SquarePen size={17} /><span>New chat</span>
        </button>
      </header>
      <section className={t.chat} aria-label="SolvePlot Tutor">
        <div className={t.log} ref={log}>
          {empty && !busy ? (
            <div className={t.welcome}>
              <svg aria-hidden className={t.brand} viewBox="0 0 96 96" fill="none">
                <rect x="6" y="6" width="84" height="84" rx="26" fill="#64bffa" />
                <rect x="6" y="6" width="84" height="79" rx="26" fill="#97d9ff" />
                <path
                  d="M26 54C37 54 37 27 48 27S59 54 70 54M24 40H72"
                  stroke="#13426a"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
                <g stroke="#103a59" strokeWidth="3.4">
                  <path d="M43 53Q48 49 53 53M20 51H25M71 51H76" />
                  <circle cx="34" cy="53" r="10" fill="#f7fdff" />
                  <circle cx="62" cy="53" r="10" fill="#f7fdff" />
                  <path d="M44 68Q48 72 52 68" strokeLinecap="round" />
                </g>
                <g fill="#103a59">
                  <ellipse cx="36" cy="53" rx="2.7" ry="4" />
                  <ellipse cx="60" cy="53" rx="2.7" ry="4" />
                </g>
                <path d="M83 0L86 10L96 13L86 16L83 26L80 16L70 13L80 10Z" fill="#ffe184" />
              </svg>
              <h1>How can I help with SAT prep?</h1>
              <div className={t.examples} aria-label="Try an example">
                {examples.map((example, i) => {
                  const [Icon, action, text] = prompts[i];
                  return (
                    <button
                      key={example.title}
                      title={example.question}
                      disabled={busy}
                      onClick={() => send(example.question)}
                    >
                      <Icon size={18} aria-hidden />
                      <span><strong>{action}</strong> {text}</span>
                      <ChevronRight size={17} />
                    </button>
                  );
                })}
              </div>
              {feedback}
            </div>
          ) : (
            <div className={t.conversation} key={active}>
              {reading && (
                <>
                  <Link className={s.mutedLink} href={"/question-bank?subject=english&english=" + reading.id}>
                    <ArrowLeft size={16} />
                    Return to question
                  </Link>
                  <details className={t.source}>
                    <summary>
                      Reading and Writing, {reading.title}
                      <ChevronDown size={17} />
                    </summary>
                    <p>{reading.passage}</p>
                    {reading.table && <PassageTable table={reading.table} />}
                    {reading.choices.map((choice, i) => (
                      <p key={choice}>
                        {"ABCD"[i]}. {choice}
                      </p>
                    ))}
                  </details>
                </>
              )}
              {(retrying ? turns.slice(0, -1) : turns).map((turn, i) => {
                const latest = i === turns.length - 1 && !busy;
                const readingTopic = reading || /sentence|transition|words in context/i.test(turn.title);
                return (
                  <div className={chatStyles.conversation} key={i}>
                    <div className={chatStyles.userMessage}>{turn.question}</div>
                    <article className={chatStyles.answer} aria-label="SolvePlot response">
                      <div className={chatStyles.author}><SolvePlotTutorIcon size={22} />SolvePlot</div>
                      <div className={chatStyles.response}>
                        <h3>{turn.title}</h3>
                        {turn.answer && <p><MathText>{turn.answer}</MathText></p>}
                        <p><MathText>{turn.explanation}</MathText></p>
                      </div>
                      <ResponseActions
                        text={[turn.title, turn.answer, turn.explanation].filter(Boolean).join("\n\n")}
                        onRetry={latest ? () => send(turn.question, true) : undefined}
                        onSuggest={latest ? (question) => { edit(question); input.current?.focus(); } : undefined}
                        suggestions={readingTopic ? ["Explain this in simpler terms", "Show me another example", "What common mistake should I avoid?"] : undefined}
                      />
                    </article>
                  </div>
                );
              })}
              {busy && <div className={chatStyles.conversation}>
                <div className={chatStyles.userMessage}>{pending}</div>
                <div className={chatStyles.thinking} role="status"><SolvePlotTutorIcon size={22} />Thinking…</div>
              </div>}
              {feedback}
            </div>
          )}
        </div>
        <div className={t.bottom}>
          {composer}
          <p className={s.muted}>
            {signedIn ? (
              "Personal questions use your daily tutor allowance. Check important answers."
            ) : (
              <>
                Try an example or a word from <Link href="/vocab">Vocab</Link>.{" "}
                <GuestSignInButton
                  reason="tutor" next={tutorPath}
                  className={t.signIn}
                />{" "}
                to ask your own question.
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
