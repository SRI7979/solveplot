"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowUp, ChevronDown, Lightbulb, X } from "lucide-react";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import PracticeActions from "@/components/practice-actions";
import { useGuestAuth } from "@/components/guest-auth-provider";
import type { TutorAnswer, TutorSource } from "@/lib/tutor";
import { cleanSelection, isExplainableSelection } from "@/lib/tutor-grounding";
import shared from "./solution-explanation.module.css";
import styles from "./tutor-panel.module.css";

export type { TutorSource };

/**
 * "Ask AI Tutor" and "Save this trick": small additions to the solution card.
 * The browser sends where to look, what the student pointed at, and their
 * optional question; the server resolves and verifies the solution context.
 */

type TutorSelection =
  { kind: "row"; row: number } | { kind: "text"; text: string };
type Ask = {
  selection: TutorSelection;
  label: string;
  question: string | null;
};
type Practice =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; problem: string; answer: string; hint: string }
  | { status: "error"; message: string };
type TutorView =
  | { status: "idle" }
  | { status: "draft"; ask: Ask }
  | { status: "loading"; ask: Ask }
  | { status: "ready"; ask: Ask; answer: TutorAnswer; practice: Practice }
  | { status: "error"; ask: Ask; message: string };

const IDLE: TutorView = { status: "idle" };
const JSON_HEADERS = { "Content-Type": "application/json" };
class TutorSignInRequired extends Error {}

function sourceKey(source: TutorSource | null): string {
  return source ? JSON.stringify(source) : "";
}

async function askTutor(
  source: TutorSource,
  selection: TutorSelection,
  question: string | null,
  practice: boolean,
  signal: AbortSignal,
): Promise<TutorAnswer> {
  const response = await fetch("/api/tutor", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      source,
      selection,
      practice,
      ...(question ? { question } : {}),
    }),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) throw new TutorSignInRequired("Sign in to continue with the AI Tutor.");
  if (!response.ok || !data || typeof data.meaning !== "string") {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : "The tutor could not answer. Please try again.",
    );
  }
  return data as TutorAnswer;
}

export type Tutor = {
  source?: TutorSource;
  enabled: boolean;
  view: TutorView;
  openAt: "top" | null;
  open(selection: TutorSelection, label: string): void;
  submit(question: string): void;
  retry(): void;
  edit(preserveQuestion?: boolean): void;
  requestPractice(): void;
  close(): void;
};

/** One tutor conversation per solution: a new technique or problem starts fresh. */
export function useTutor(source: TutorSource | null): Tutor {
  const { requireSignIn, requestSignIn } = useGuestAuth();
  const key = sourceKey(source);
  const [state, setState] = useState<{ key: string; view: TutorView }>({
    key,
    view: IDLE,
  });
  const request = useRef<AbortController | null>(null);
  // The control that opened the panel gets focus back when it closes.
  const opener = useRef<HTMLElement | null>(null);
  // A switched technique or problem cancels a question about the old one.
  useEffect(() => () => request.current?.abort(), [key]);
  const view = state.key === key ? state.view : IDLE;

  function start(): AbortController {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    return controller;
  }

  function open(selection: TutorSelection, label: string) {
    if (!source) return;
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      !active.closest("[data-tutor-panel]")
    )
      opener.current = active;
    request.current?.abort();
    request.current = null;
    setState({
      key,
      view: { status: "draft", ask: { selection, label, question: null } },
    });
  }

  function send(current: Ask) {
    if (!source) return;
    if (requireSignIn("tutor")) return;
    const controller = start();
    setState({ key, view: { status: "loading", ask: current } });
    askTutor(
      source,
      current.selection,
      current.question,
      false,
      controller.signal,
    ).then(
      (answer) => {
        if (request.current === controller)
          setState({
            key,
            view: {
              status: "ready",
              ask: current,
              answer,
              practice: { status: "idle" },
            },
          });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof TutorSignInRequired) requestSignIn("tutor");
        setState({
          key,
          view: {
            status: "error",
            ask: current,
            message:
              error instanceof Error
                ? error.message
                : "The tutor could not answer.",
          },
        });
      },
    );
  }

  function submit(question: string) {
    if (view.status === "idle" || view.status === "loading") return;
    if (view.status === "ready" && !question.trim()) return;
    send({ ...view.ask, question: question.trim() || null });
  }

  function retry() {
    if (view.status === "error") send(view.ask);
  }

  function edit(preserveQuestion = false) {
    if (view.status !== "ready" && view.status !== "error" && view.status !== "loading") return;
    request.current?.abort();
    request.current = null;
    setState({
      key,
      view: {
        status: "draft",
        ask: {
          ...view.ask,
          question: preserveQuestion ? view.ask.question : null,
        },
      },
    });
  }

  function requestPractice() {
    if (!source || view.status !== "ready") return;
    if (requireSignIn("practice")) return;
    const ready = view;
    const controller = start();
    setState({ key, view: { ...ready, practice: { status: "loading" } } });
    askTutor(
      source,
      ready.ask.selection,
      ready.ask.question,
      true,
      controller.signal,
    ).then(
      (answer) => {
        if (request.current !== controller) return;
        const practice: Practice = answer.practice
          ? { status: "ready", ...answer.practice }
          : {
              status: "error",
              message: "No practice problem came back. Try again.",
            };
        setState({ key, view: { ...ready, practice } });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof TutorSignInRequired) requestSignIn("practice");
        setState({
          key,
          view: {
            ...ready,
            practice: {
              status: "error",
              message:
                error instanceof Error
                  ? error.message
                  : "The practice problem did not load.",
            },
          },
        });
      },
    );
  }

  function close() {
    request.current?.abort();
    request.current = null;
    setState({ key, view: IDLE });
    const target = opener.current;
    opener.current = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }

  const openAt = view.status === "idle" ? null : "top";
  return {
    source: source ?? undefined,
    enabled: source !== null,
    view,
    openAt,
    open,
    submit,
    retry,
    edit,
    requestPractice,
    close,
  };
}

/** Never part of what a student is asking about. */
const NOT_CONTENT =
  "button, h3, h4, summary, [data-tutor-ignore], [data-tutor-panel]";

/**
 * The selected text, as the server can verify it: rendered math is replaced
 * by its own LaTeX (a partly selected formula counts as the whole formula),
 * and controls, headings, labels, and the tutor's own panel are left out, so
 * a selection that runs over "Line 2" or "The idea" still matches the text
 * under it. `display` is what the student actually sees.
 */
function selectionTexts(range: Range): { query: string; display: string } {
  const expanded = range.cloneRange();
  const formula = (node: Node) =>
    (node instanceof Element ? node : node.parentElement)?.closest(".katex") ??
    null;
  const first = formula(expanded.startContainer);
  const last = formula(expanded.endContainer);
  if (first) expanded.setStartBefore(first);
  if (last) expanded.setEndAfter(last);
  const query = expanded.cloneContents();
  const display = expanded.cloneContents();
  for (const fragment of [query, display])
    fragment.querySelectorAll(NOT_CONTENT).forEach((node) => node.remove());
  query.querySelectorAll(".katex").forEach((node) => {
    const tex =
      node.querySelector('annotation[encoding="application/x-tex"]')
        ?.textContent ?? "";
    node.replaceWith(document.createTextNode(` ${tex} `));
  });
  display.querySelectorAll(".katex-mathml").forEach((node) => node.remove());
  return {
    query: cleanSelection(query.textContent ?? ""),
    display: cleanSelection(display.textContent ?? ""),
  };
}

type Offer = {
  text: string;
  display: string;
  top: number;
  left: number;
  portal: Element;
};

function readOffer(container: HTMLElement | null): Offer | null {
  const selection = window.getSelection();
  if (
    !container ||
    !selection ||
    selection.isCollapsed ||
    selection.rangeCount === 0
  )
    return null;
  const range = selection.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;
  const ancestor =
    range.commonAncestorContainer instanceof Element
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;
  // Wholly inside a heading, a label, a control, or the tutor's own answer: nothing to explain.
  if (ancestor?.closest(NOT_CONTENT)) return null;
  const { query, display } = selectionTexts(range);
  if (!isExplainableSelection(query)) return null;
  const rect = range.getBoundingClientRect();
  const box = container.getBoundingClientRect();
  let top = 0;
  let bottom = window.innerHeight;
  // A selection near the bottom of the scrolling explanation still needs a
  // reachable action. Position the action in the shell, outside that clipping pane.
  for (
    let parent = container.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (/(auto|scroll|hidden)/.test(getComputedStyle(parent).overflowY)) {
      const bounds = parent.getBoundingClientRect();
      top = Math.max(top, bounds.top);
      bottom = Math.min(bottom, bounds.bottom);
    }
  }
  if (rect.bottom < top || rect.top > bottom) return null;
  const portal = container.closest(".solveplot-shell");
  if (!portal) return null;
  return {
    portal,
    text: query,
    display: display || query,
    top: Math.max(
      top + 6,
      Math.min(
        rect.bottom + 48 < bottom ? rect.bottom + 6 : rect.top - 46,
        bottom - 46,
      ),
    ),
    left: Math.max(
      8,
      Math.min(rect.left, box.right - 156, window.innerWidth - 164),
    ),
  };
}

function shorten(text: string, length = 60): string {
  return text.length > length
    ? `${text.slice(0, length - 1).trimEnd()}…`
    : text;
}

/** Offers the tutor beside text selected inside the solution card. */
export function SelectionAskTutor({
  tutor,
  containerRef,
}: {
  tutor: Tutor;
  containerRef: RefObject<HTMLElement | null>;
}) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const enabled = tutor.enabled;
  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    // selectionchange covers mouse, touch, and keyboard selection alike.
    const update = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => setOffer(readOffer(containerRef.current)),
        150,
      );
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOffer(null);
    };
    document.addEventListener("selectionchange", update);
    document.addEventListener("keydown", dismiss);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [enabled, containerRef]);
  if (!enabled || !offer) return null;
  return createPortal(
    <button
      type="button"
      className={`${shared.copyButton} ${styles.selectionButton} copyButton`}
      style={{ top: offer.top, left: offer.left }}
      // Keep the selection while the button is pressed.
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => {
        tutor.open(
          { kind: "text", text: offer.text },
          `“${shorten(offer.display)}”`,
        );
        setOffer(null);
        window.getSelection()?.removeAllRanges();
      }}
      aria-label={`Ask AI Tutor about the selected text: ${shorten(offer.display, 80)}`}
      data-testid="ask-ai-tutor-selection"
      data-motion="tutor"
    >
      <TutorIcon />
      Ask AI Tutor
    </button>,
    offer.portal,
  );
}

export function TutorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 17c5 0 4-10 9-10s4 10 9 10M3 12h18"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div className={shared.skeletonLines} role="status">
      <span className={shared.srOnly}>{label}</span>
      <span className={shared.purposeShimmer} aria-hidden="true" />
      <span
        className={`${shared.purposeShimmer} ${shared.shimmerShort}`}
        aria-hidden="true"
      />
    </div>
  );
}

function fitQuestionField(input: HTMLTextAreaElement) {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 144)}px`;
}

function TutorComposer({
  initialQuestion,
  context,
  followUp = false,
  disabled = false,
  autoFocus = false,
  onSubmit,
}: {
  initialQuestion: string;
  context: "line" | "text";
  followUp?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onSubmit: (question: string) => void;
}) {
  const [question, setQuestion] = useState(initialQuestion);
  const input = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  useEffect(() => {
    if (!autoFocus) return;
    input.current?.focus({ preventScroll: true });
    input.current?.closest("[data-tutor-panel]")?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [autoFocus]);
  useEffect(() => {
    if (input.current) fitQuestionField(input.current);
  }, [question]);
  useEffect(() => {
    const field = input.current;
    if (!field) return;
    let width = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (field.clientWidth === width) return;
      width = field.clientWidth;
      fitQuestionField(field);
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);
  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && (!followUp || question.trim())) onSubmit(question);
      }}
    >
      <label className={shared.srOnly} htmlFor={inputId}>
        {followUp ? `Ask another question about this ${context}` : `Ask about this ${context}`}
      </label>
      <div className={styles.inputBubble}>
      <textarea
        ref={input}
        id={inputId}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        disabled={disabled}
        maxLength={500}
        rows={1}
        aria-describedby={!followUp ? `${inputId}-help` : undefined}
        placeholder={followUp ? "Ask a follow-up…" : "Ask a question…"}
      />
        <button type="submit" className={styles.sendButton} disabled={disabled || (followUp && !question.trim())} aria-label={question.trim() ? "Send question" : followUp ? "Send question" : `Explain this ${context}`}>
          <ArrowUp size={21} strokeWidth={2.5} />
        </button>
      </div>
      {!followUp && <p id={`${inputId}-help`} className={styles.composerHelp}>Add a question, or send for an explanation</p>}
    </form>
  );
}

/** The tutor's question and answer, inline in the solution card. */
export function TutorPanel({ tutor }: { tutor: Tutor }) {
  const { view } = tutor;
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const ask = view.status === "idle" ? null : view.ask;
  // The composer focuses its input; a submitted question focuses its answer.
  useEffect(() => {
    if (!ask || view.status === "draft") return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [ask, view.status]);
  if (view.status === "idle") return null;
  return (
    <section
      className={styles.panel}
      aria-labelledby={titleId}
      data-tutor-panel
      data-selection={view.ask.selection.kind}
      data-testid="tutor-panel"
      onKeyDown={(event) => {
        // A practice dialog owns Escape while it is open.
        if (event.target instanceof Element && event.target.closest("dialog")) return;
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.stopPropagation();
          tutor.close();
        }
      }}
    >
      <div className={styles.heading}>
        <h3 id={titleId} ref={heading} tabIndex={-1}>
          About {view.ask.selection.kind === "row" ? `calculator line ${view.ask.selection.row}` : view.ask.label}
        </h3>
        <button
          type="button"
          className={styles.closeButton}
          onClick={tutor.close}
          aria-label="Close the tutor"
        >
          <X size={21} />
        </button>
      </div>
      <div className={styles.response} aria-live="polite" aria-busy={view.status === "loading"}>
        {view.status === "draft" ? null : view.status === "loading" ? (
          <Loading label="The tutor is writing an answer…" />
        ) : view.status === "error" ? (
          <div className={styles.actions}>
            <p className={styles.error} role="alert">
              {view.message}
            </p>
            <div className={styles.actionButtons}>
              <button
                type="button"
                className={`${shared.retryButton} secondaryButton`}
                onClick={() => tutor.edit(true)}
              >
                Edit question
              </button>
              <button
                type="button"
                className={`${shared.retryButton} secondaryButton`}
                onClick={tutor.retry}
              >
                Try again
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className={styles.meaning}>
              <MathText>{view.answer.meaning}</MathText>
            </p>
            {view.answer.example && (
              <>
                <p className={styles.exampleLabel}>
                  <MathText>{view.answer.example.description}</MathText>
                </p>
                {view.answer.example.rows.map((row, index) => (
                  <div
                    key={index}
                    className={styles.exampleRow}
                    tabIndex={0}
                    role="region"
                    aria-label={`Example expression ${index + 1}`}
                  >
                    <MathExpression latex={row} />
                  </div>
                ))}
              </>
            )}
            <details className={styles.explanation}>
              <summary>Why this step <ChevronDown size={15} /></summary>
              <p><MathText>{view.answer.whyHere}</MathText></p>
            </details>
            {tutor.source && tutor.source.kind !== "bank" ? (
              <PracticeActions source={tutor.source} techniqueName={null} compact />
            ) : (
              <PracticeSection practice={view.practice} onRequest={tutor.requestPractice} />
            )}
          </>
        )}
      </div>
      <TutorComposer
        key={`${view.status}:${view.ask.question ?? ""}:${view.ask.selection.kind === "text" ? view.ask.selection.text : view.ask.selection.row}`}
        initialQuestion={view.status === "ready" ? "" : view.ask.question ?? ""}
        context={view.ask.selection.kind === "row" ? "line" : "text"}
        followUp={view.status === "ready"}
        disabled={view.status === "loading"}
        autoFocus={view.status === "draft"}
        onSubmit={tutor.submit}
      />
    </section>
  );
}

function PracticeSection({
  practice,
  onRequest,
}: {
  practice: Practice;
  onRequest: () => void;
}) {
  if (practice.status === "idle") {
    return (
      <div className={styles.actions}>
        <button
          type="button"
          className={`${shared.retryButton} secondaryButton`}
          onClick={onRequest}
        >
          Practice problem
        </button>
      </div>
    );
  }
  if (practice.status === "loading")
    return (
      <div className={styles.practice}>
        <h4>Practice problem</h4>
        <Loading label="Writing a practice problem…" />
      </div>
    );
  if (practice.status === "error") {
    return (
      <div className={styles.actions}>
        <p className={styles.error} role="alert">
          {practice.message}
        </p>
        <button
          type="button"
          className={`${shared.retryButton} secondaryButton`}
          onClick={onRequest}
        >
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className={styles.practice} data-testid="tutor-practice">
      <h4>Practice problem</h4>
      <p>
        <MathText>{practice.problem}</MathText>
      </p>
      <details className={styles.practiceDisclosure}>
        <summary><Lightbulb size={16} /> Hint <ChevronDown size={15} /></summary>
        <p>
          <MathText>{practice.hint}</MathText>
        </p>
      </details>
      <details className={styles.practiceDisclosure}>
        <summary>Answer <ChevronDown size={15} /></summary>
        <p>
          <MathText>{practice.answer}</MathText>
        </p>
      </details>
    </div>
  );
}

/** "Save this trick" ⇄ "Saved": bookmarks the technique of this solution (the server resolves what is saved). */
export function SaveTrickButton({ source }: { source: TutorSource }) {
  const { requireSignIn, requestSignIn } = useGuestAuth();
  const key = sourceKey(source);
  type SaveState = {
    key: string;
    status: "idle" | "saving" | "saved" | "removing" | "error";
    id: string | null;
    message?: string;
  };
  const [state, setState] = useState<SaveState>({
    key,
    status: "idle",
    id: null,
  });
  const current: SaveState =
    state.key === key ? state : { key, status: "idle", id: null };
  const busy = current.status === "saving" || current.status === "removing";

  async function toggle() {
    if (busy) return;
    if (requireSignIn("save")) return;
    const remove = current.status === "saved" && current.id !== null;
    setState({ key, status: remove ? "removing" : "saving", id: current.id });
    try {
      const response = await fetch("/api/tricks", {
        method: remove ? "DELETE" : "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(remove ? { id: current.id } : { source }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) requestSignIn("save");
      // Removing a trick that is already gone is still removed.
      if (!response.ok && !(remove && response.status === 404)) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : remove
              ? "Could not remove this trick. Please try again."
              : "Could not save this trick. Please try again.",
        );
      }
      if (!remove && typeof data?.trick?.id !== "string")
        throw new Error("The trick was not saved. Please try again.");
      setState(
        remove
          ? { key, status: "idle", id: null }
          : { key, status: "saved", id: data.trick.id },
      );
    } catch (error) {
      setState({
        key,
        status: remove ? "saved" : "error",
        id: current.id,
        message:
          error instanceof Error
            ? error.message
            : remove
              ? "Could not remove this trick. Please try again."
              : "Could not save this trick. Please try again.",
      });
    }
  }

  const label = {
    idle: "Save this trick",
    saving: "Saving…",
    saved: "Saved",
    removing: "Removing…",
    error: "Not saved. Retry",
  }[current.status];
  return (
    <span className={styles.saveControl}>
      <button
        type="button"
        className={`${shared.copyButton} secondaryButton`}
        onClick={toggle}
        disabled={busy}
        aria-pressed={current.status === "saved"}
        title={
          current.status === "saved"
            ? "Saved to your tricks · click to remove"
            : "Keep this technique in Saved tricks"
        }
        data-testid="save-trick"
      >
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
          <path
            d="M6 3.5h8a1 1 0 0 1 1 1v12l-5-3.2-5 3.2v-12a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            fill={current.status === "saved" ? "currentColor" : "none"}
          />
        </svg>
        {label}
      </button>
      {current.message && (
        <span className={styles.saveError} role="alert">
          {current.message}
        </span>
      )}
    </span>
  );
}
