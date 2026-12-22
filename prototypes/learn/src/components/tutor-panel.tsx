"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import PracticeActions from "@learn/mock/practice-actions";
import { useMockWorkspace } from "@learn/mock/workspace-store";
import { Bookmark } from "lucide-react";
import type { TutorAnswer, TutorSource } from "@/lib/tutor";
import { cleanSelection, isExplainableSelection } from "@/lib/tutor-grounding";
import shared from "./solution-explanation.module.css";
import styles from "./tutor-panel.module.css";

export type { TutorSource };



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


import { REPLIES } from "@learn/mock/fixtures";

/** Preview controller: authored replies only; no requests are sent. */
export function useTutor(source: TutorSource | null): Tutor {
  const [view, setView] = useState<TutorView>({ status: "idle" });
  const workspace = useMockWorkspace();
  const problem = source?.kind === "history" ? workspace.problems.find(item => item.id === source.problemId) : null;
  function submit(question: string) {
    if (view.status === "idle") return;
    const row = /round/i.test(question) ? 3 : view.ask.selection.kind === "row" ? view.ask.selection.row : 2;
    const expression = view.ask.selection.kind === "row" ? problem?.solution.expressions[view.ask.selection.row - 1] : null;
    const answer: TutorAnswer = problem?.id !== "sample-bracket" && problem ? {
      title: "Sample tutor reply",
      meaning: expression?.purpose || problem.solution.why,
      whyHere: problem.solution.readAnswer || "Read the requested value from the calculator.",
      example: expression ? { description: "The calculator entry is:", rows: [expression.latex] } : null,
      practice: null,
    } : { ...REPLIES[row] ?? REPLIES[2], title: "Sample tutor reply" };
    setView({ status: "ready", ask: { ...view.ask, question: question.trim() || null }, answer, practice: { status: "idle" } });
  }
  return {
    enabled: Boolean(source), view, openAt: view.status === "idle" ? null : "top",
    open: (selection, label) => setView({ status: "draft", ask: { selection, label, question: null } }),
    submit, retry: () => submit(view.status === "idle" ? "" : view.ask.question ?? ""),
    edit: () => { if (view.status !== "idle") setView({ status: "draft", ask: view.ask }); },
    requestPractice: () => { if (view.status === "ready") setView({ ...view, practice: { status: "ready", problem: "One root of 2x² − 9x + 1 = 0 is (a + sqrt(b))/4. Find a + b.", answer: "82", hint: "Fit both root forms to both intercepts." } }); },
    close: () => setView({ status: "idle" }),
  };
}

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

function TutorComposer({
  initialQuestion,
  onSubmit,
}: {
  initialQuestion: string;
  onSubmit: (question: string) => void;
}) {
  const [question, setQuestion] = useState(initialQuestion);
  const input = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.closest("[data-tutor-panel]")?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, []);
  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(question);
      }}
    >
      <label htmlFor={inputId}>
        Add a question <span>(optional)</span>
      </label>
      <textarea
        className="appField"
        ref={input}
        id={inputId}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        maxLength={500}
        rows={2}
        placeholder="What would you like to understand?"
      />
      <div className={styles.composerActions}>
        <span>Leave blank for an explanation of the highlighted text</span>
        <button type="submit" className={`${styles.askButton} primaryButton`} data-motion="tutor">
          <TutorIcon /> Ask AI Tutor
        </button>
      </div>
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
    heading.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [ask, view.status]);
  if (view.status === "idle") return null;
  return (
    <section
      className={styles.panel}
      aria-labelledby={titleId}
      data-tutor-panel
      data-testid="tutor-panel"
    >
      <div className={styles.heading}>
        <h3 id={titleId} ref={heading} tabIndex={-1}>
          {view.status === "ready" ? view.answer.title : "Ask AI Tutor"}
        </h3>
        <button
          type="button"
          className={`${shared.copyButton} secondaryButton`}
          onClick={tutor.close}
          aria-label="Close the tutor"
        >
          Close
        </button>
      </div>
      <p className={styles.about}>About {view.ask.label}</p>
      <div aria-live="polite">
        {view.status === "draft" ? (
          <TutorComposer
            key={`${view.ask.selection.kind}:${view.ask.selection.kind === "text" ? view.ask.selection.text : view.ask.selection.row}`}
            initialQuestion={view.ask.question ?? ""}
            onSubmit={tutor.submit}
          />
        ) : view.status === "loading" ? (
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
            <p>
              <MathText>{view.answer.meaning}</MathText>
            </p>
            <h4>Why it’s used here</h4>
            <p>
              <MathText>{view.answer.whyHere}</MathText>
            </p>
            {view.answer.example && (
              <>
                <h4>Example</h4>
                <p>
                  <MathText>{view.answer.example.description}</MathText>
                </p>
                {view.answer.example.rows.map((row, index) => (
                  <div
                    key={index}
                    className={`${shared.equation} ${styles.exampleRow}`}
                  >
                    <MathExpression latex={row} />
                  </div>
                ))}
              </>
            )}
            {tutor.source ? (
              <PracticeActions source={tutor.source} techniqueName={null} />
            ) : (
              <PracticeSection practice={view.practice} onRequest={tutor.requestPractice} />
            )}
            <button
              type="button"
              className={`${styles.anotherButton} textControl`}
              onClick={() => tutor.edit()}
            >
              Ask another question about this text
            </button>
          </>
        )}
      </div>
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
      <>
        <h4>Practice problem</h4>
        <Loading label="Writing a practice problem…" />
      </>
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
    <div data-testid="tutor-practice">
      <h4>Practice problem</h4>
      <p>
        <MathText>{practice.problem}</MathText>
      </p>
      <details className={shared.transcription}>
        <summary className="disclosureControl">Show hint</summary>
        <p>
          <MathText>{practice.hint}</MathText>
        </p>
      </details>
      <details className={shared.transcription}>
        <summary className="disclosureControl">Show answer</summary>
        <p>
          <MathText>{practice.answer}</MathText>
        </p>
      </details>
    </div>
  );
}


export function SaveTrickButton({ source }: { source: TutorSource }) {
  const workspace = useMockWorkspace();
  const id = source.kind === "history" ? source.problemId : "sample-bracket";
  const problem = workspace.problems.find(item => item.id === id);
  const saved = workspace.tricks.some(item => item.problemId === id);
  if (!problem) return null;
  return <button type="button" className={`${shared.copyButton} secondaryButton`} aria-pressed={saved} data-testid="save-trick" onClick={() => workspace.toggleTrick(problem)}><Bookmark size={15} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save this trick"}</button>;
}

