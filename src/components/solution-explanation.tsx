"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { SHOW_CALCULATOR_EVENT } from "@/lib/workspace-events";
import { tableText } from "@/lib/desmos-data-table";
import CalculatorDataTable from "./calculator-data-table";
import MathRequirements from "./math-requirements";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import PracticeActions from "@/components/practice-actions";
import {
  expressionsKey,
  useCalculatorRows,
  useCalculatorTrace,
} from "@/components/calculator-verification";
import {
  reconcileWithCalculator,
  type CalculatorCheck,
} from "@/lib/answer-consistency";
import type { Solution } from "@/lib/solver-schema";
import { splitAnswerLabel } from "@/lib/math-text";
import type { ExplanationStatus } from "@/lib/technique-selection-ui";
import { usePreflightGate } from "./preflight-gate";
import type { PreflightVerdict } from "@/lib/desmos-preflight";
import {
  SaveTrickButton,
  SelectionAskTutor,
  TutorPanel,
  TutorIcon,
  useTutor,
  type Tutor,
  type TutorSource,
} from "./tutor-panel";
import styles from "./solution-explanation.module.css";

// "unverified" renders nothing; only "contradicted" gets a banner treatment.
const checkStyles: Record<"contradicted", string> = {
  contradicted: styles.checkContradicted,
};

// The current solve and saved history render the same canonical solution.
export default function SolutionExplanation({
  solution,
  techniqueSelector,
  explanationStatus = "ready",
  onRetryExplanation,
  tutorSource,
  tutorController,
  inlineTutor = true,
  saveControl,
  practiceControl,
  onShowCalculator,
  onCalculatorError,
}: {
  solution: Solution;
  /** The live solver's selectable, preflight-verified routes. */
  techniqueSelector?: React.ReactNode;
  /**
   * "pending": this technique's explanation is being written, so its prose
   * shows as a skeleton; "failed": it did not arrive, so the panel offers a
   * retry. Rows and the answer render the same in every state.
   */
  explanationStatus?: ExplanationStatus;
  onRetryExplanation?: () => void;
  /** Which solve or saved problem this is, for "Ask AI Tutor" and "Save this trick"; without it neither appears. */
  tutorSource?: TutorSource;
  /** Optional local controller for an interactive example of this same UI. */
  tutorController?: Tutor;
  /** A workspace may render its tutor in a separate, shared help panel. */
  inlineTutor?: boolean;
  /** Optional local save interaction; omitted callers use their real source. */
  saveControl?: React.ReactNode;
  /** Public samples can offer sign-in without inventing a server-owned source. */
  practiceControl?: React.ReactNode;
  onShowCalculator?: () => void;
  onCalculatorError?: (batchKey: string, verdict: Extract<PreflightVerdict, { status: "error" }>) => void;
}) {
  const ideaId = useId();
  const pending = explanationStatus === "pending";
  const failed = explanationStatus === "failed";
  const techniqueName = solution.trick || "this technique";
  const calculatorRows = useCalculatorRows();
  const { selection, select, traceId } = useCalculatorTrace();
  const tracedRow =
    selection?.key === expressionsKey(solution.expressions)
      ? selection.row
      : null;
  // The copyable lines are calculator rows too: they are shown only for a
  // batch the hidden Desmos instance reported clean, like the calculator.
  const { payload, gate } = usePreflightGate(solution.expressions, solution.answerState, solution.result);
  const reportedFailure = useRef<string | null>(null);
  useEffect(() => {
    if (gate.status !== "error" || !onCalculatorError || reportedFailure.current === payload.key) return;
    reportedFailure.current = payload.key;
    onCalculatorError(payload.key, gate.verdict);
  }, [gate, onCalculatorError, payload.key]);
  const liveTutor = useTutor(tutorSource ?? null);
  const tutor = tutorController ?? liveTutor;
  const renderedSaveControl =
    gate.status === "error"
      ? null
      : saveControl !== undefined
      ? saveControl
      : tutorSource
        ? <SaveTrickButton source={tutorSource} />
        : null;
  const card = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState<{
    row: number;
    ok: boolean;
  } | null>(null);
  const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copyTimeout.current) clearTimeout(copyTimeout.current);
    },
    [],
  );
  async function copyLine(latex: string, row: number) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(latex);
      ok = true;
    } catch {
      /* The formula remains selectable. */
    }
    setCopyStatus({ row, ok });
    if (copyTimeout.current) clearTimeout(copyTimeout.current);
    copyTimeout.current = setTimeout(() => setCopyStatus(null), 2500);
  }
  // Only rows computed for THIS expression batch may confirm or correct it.
  const check = useMemo<CalculatorCheck>(() => {
    if (
      solution.status !== "solved" ||
      solution.expressions.length === 0 ||
      !solution.result ||
      solution.result.row === null ||
      !calculatorRows ||
      calculatorRows.key !== expressionsKey(solution.expressions)
    ) {
      return { status: "unverified" };
    }
    const row = calculatorRows.rows[solution.result.row];
    if (!row || row.isError) return { status: "unverified" };
    return reconcileWithCalculator(solution, row.evaluation);
  }, [solution, calculatorRows]);

  if (solution.status === "needs_clarification") {
    return (
      <div className={styles.clarification} role="status">
        <h3>Check your upload</h3>
        <p>
          <MathText>
            {solution.clarification ||
              "Upload one complete, readable math question with its answer choices."}
          </MathText>
        </p>
        {solution.question && (
          <details>
            <summary className="disclosureControl">What we could read <ChevronDown size={16} /></summary>
            <p>
              <MathText>{solution.question}</MathText>
            </p>
          </details>
        )}
      </div>
    );
  }

  const answer =
    check.status === "contradicted" ? check.answer : solution.answer;
  const readAnswer =
    check.status === "contradicted" ? check.readAnswer : solution.readAnswer;
  const formattedAnswer = splitAnswerLabel(answer);
  const [summary, ...reasoning] = (solution.why ?? "").split(/(?<=[.!?])\s+(?=[A-Z])/);
  const compact = tutorSource?.kind === "bank";
  // A sentence answer (an interpretation choice) reads as text, not a headline value.
  const proseAnswer = formattedAnswer.text.replace(/\$[^$]*\$/g, "").split(/\s+/)
    .filter(word => /[a-z]{2,}/i.test(word)).length >= 5;

  return (
    <div className={styles.solution} ref={card}>
      <div className={styles.answerBox} data-testid="answer" data-calculator-status={gate.status}>
        <div className={styles.answerHeading} data-tutor-ignore>
          {gate.status !== "error" && <span className={styles.answerCheck}>
            <Check size={16} />
          </span>}
          <span className={styles.eyebrow}>Answer</span>
        </div>
        <div className={styles.answerValue} data-prose={proseAnswer || undefined}>
          {/^-?\d+(?:\.\d+)?$/.test(formattedAnswer.text.trim()) ? (
            formattedAnswer.text
          ) : (
            <MathText>{formattedAnswer.text}</MathText>
          )}
        </div>
        {formattedAnswer.label && (
          <span className={styles.answerChoice}>
            Choice {formattedAnswer.label}
          </span>
        )}
        {gate.status === "clean" && check.status === "verified" && (
          <span
            className={styles.verifiedBadge}
            data-testid="verified-badge"
            title={`${check.message} This checks the calculator readout, not every condition in the problem.`}
          >
            <svg
              viewBox="0 0 16 16"
              width="12"
              height="12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 8.5 6.2 12 13 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Readout checked
          </span>
        )}
      </div>
      {techniqueSelector ?? (
        <h3 className={styles.strategyTitle}>
          {solution.trick ||
            (solution.expressions.length ? "Desmos method" : "Solution")}
        </h3>
      )}
      {check.status === "contradicted" && (
        <p
          className={`${styles.calculatorCheck} ${checkStyles.contradicted}`}
          role="status"
          data-testid="calculator-check"
          data-status={check.status}
        >
          <MathText>{check.message}</MathText>
        </p>
      )}
      {inlineTutor && tutor.openAt === "top" && <TutorPanel tutor={tutor} />}
      {/* The idea is this technique's own, from its explanation: never the
          problem-level structure line, which reads the same for every technique. */}
      {pending ? (
        <section
          className={styles.structureNote}
          aria-labelledby={ideaId}
          aria-busy="true"
          data-testid="explanation-skeleton"
        >
          <div className={styles.ideaHeading}>
            <h3 id={ideaId} className={styles.srOnly}>
              Strategy
            </h3>
          </div>
          <span className={styles.srOnly} role="status">
            Writing the explanation for {techniqueName}…
          </span>
          <div className={styles.skeletonLines} aria-hidden="true">
            <span className={styles.purposeShimmer} />
            <span
              className={`${styles.purposeShimmer} ${styles.shimmerShort}`}
            />
          </div>
        </section>
      ) : failed ? (
        <div
          className={styles.explanationFailed}
          role="status"
          data-testid="explanation-failed"
        >
          <p>The explanation for {techniqueName} did not load.</p>
          {onRetryExplanation && (
            <button
              type="button"
              className={`${styles.retryButton} secondaryButton`}
              onClick={onRetryExplanation}
              data-testid="explanation-retry"
            >
              Try again
            </button>
          )}
          {renderedSaveControl}
        </div>
      ) : solution.why ? (
        <section
          className={styles.structureNote}
          aria-labelledby={ideaId}
          data-testid="structure"
        >
          <div className={styles.ideaHeading}>
            <h3 id={ideaId} className={styles.srOnly}>
              Strategy
            </h3>
          </div>
          <p><MathText>{summary}</MathText></p>
          {(reasoning.length > 0 || (compact && solution.handMath)) && (
            <details className={styles.whyDetail}>
              <summary className="disclosureControl">
                Why this works <ChevronDown size={14} />
              </summary>
              {reasoning.length > 0 && <p><MathText>{reasoning.join(" ")}</MathText></p>}
              {compact && solution.handMath && <MathRequirements text={solution.handMath} />}
            </details>
          )}
          {!compact && solution.handMath && <MathRequirements text={solution.handMath} />}
        </section>
      ) : renderedSaveControl ? (
        <div className={`${styles.ideaHeading} ${styles.saveRow}`}>
          {renderedSaveControl}
        </div>
      ) : null}
      {solution.expressions.length > 0 && gate.status === "pending" ? (
        <>
          <div className={styles.sectionHeading}>
            <h3>In Desmos</h3>
          </div>
          <div
            className={styles.rowsPending}
            role="status"
            data-testid="rows-pending"
          >
            <span className={styles.srOnly}>Checking the Desmos lines…</span>
            {solution.expressions.map((_, index) => (
              <span
                key={index}
                className={styles.purposeShimmer}
                aria-hidden="true"
              />
            ))}
          </div>
        </>
      ) : solution.expressions.length > 0 && gate.status !== "clean" ? (
        <p
          className={styles.rowsWithheld}
          role="status"
          data-testid="rows-withheld-explanation"
        >
          {gate.status === "unverified"
            ? "The Desmos lines for this method could not be checked, so they are not shown. Reload the page to try again."
            : onCalculatorError
              ? "These calculator entries need repair. Checking another method…"
              : "These calculator entries failed their check and have been hidden."}
        </p>
      ) : solution.expressions.length > 0 ? (
        <>
          <div className={styles.sectionHeading}>
            <h3>In Desmos</h3>
            <span>
              {solution.expressions.length}{" "}
              {solution.expressions.length === 1 ? "line" : "lines"}
            </span>
          </div>
          <ol
            className={styles.expressionSteps}
            aria-label="Desmos line explanations"
          >
            {solution.expressions.map((expression, index) => (
              <li
                key={index}
                id={`${traceId}-row-${index + 1}`}
                tabIndex={-1}
                data-active={tracedRow === index + 1 || undefined}
                data-testid="explanation-line"
              >
                <div className={styles.lineHeading} data-tutor-ignore>
                  <button
                    type="button"
                    className={styles.stepSelect}
                    data-calculator-row-label
                    aria-pressed={tracedRow === index + 1}
                    aria-label={`Select step ${index + 1}: Enter line ${index + 1}`}
                    onClick={() =>
                      select(tracedRow === index + 1 ? null : {
                        key: expressionsKey(solution.expressions),
                        row: index + 1,
                      })
                    }
                  >
                    <span className={styles.stepNumber}>
                      {index + 1}
                    </span>
                    <span>
                      <strong>{expression.table ? "Add a table" : "Enter in Desmos"}</strong>
                    </span>
                  </button>
                  <span className={styles.lineActions}>
                    {tutor.enabled && (
                      <button
                        type="button"
                        className={styles.copyButton}
                        onClick={() =>
                          tutor.open(
                            { kind: "row", row: index + 1 },
                            `calculator line ${index + 1}`,
                          )
                        }
                        aria-label={`Ask AI about line ${index + 1}`}
                        data-motion="tutor"
                      >
                        <TutorIcon /> Ask AI
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.copyButton}
                      onClick={() => copyLine(expression.table ? tableText(expression.table) : expression.latex, index)}
                      aria-label={`Copy line ${index + 1}`}
                      data-motion="copy"
                      data-copied={copyStatus?.row === index && copyStatus.ok || undefined}
                    >
                      {copyStatus?.row === index && copyStatus.ok ? <Check size={15} /> : <svg
                        viewBox="0 0 20 20"
                        width="15"
                        height="15"
                        fill="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="7"
                          y="7"
                          width="9"
                          height="10"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M11 4V3H5a2 2 0 0 0-2 2v7h1"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>}
                      {copyStatus?.row === index
                        ? copyStatus.ok
                          ? "Copied"
                          : "Select to copy"
                        : "Copy"}
                    </button>
                  </span>
                </div>
                <div
                  className={styles.equation}
                  tabIndex={0}
                  role="button"
                  aria-pressed={tracedRow === index + 1}
                  onClick={() =>
                    select(tracedRow === index + 1 ? null : {
                      key: expressionsKey(solution.expressions),
                      row: index + 1,
                    })
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      select(tracedRow === index + 1 ? null : { key: expressionsKey(solution.expressions), row: index + 1 });
                    }
                  }}
                  aria-label={`Desmos line ${index + 1}`}
                >
                  {expression.table ? <CalculatorDataTable table={expression.table} label={`Data for line ${index + 1}`} /> : <MathExpression latex={expression.latex} />}
                </div>
                {expression.purpose ? (
                  <p>
                    <MathText>{expression.purpose}</MathText>
                  </p>
                ) : pending ? (
                  <span className={styles.purposeShimmer} aria-hidden="true" />
                ) : null}
                {inlineTutor && tutor.openAt === index + 1 && <TutorPanel tutor={tutor} />}
              </li>
            ))}
          </ol>
          {!failed && (
            <div className={styles.readAnswer}>
              <span className={styles.readIcon} aria-hidden="true">
                ↳
              </span>
              <div>
                <h3>Read the result</h3>
                {pending && !readAnswer ? (
                  <span className={styles.purposeShimmer} aria-hidden="true" />
                ) : (
                  <>
                    <p>
                      <MathText>
                        {readAnswer ??
                          "Read the requested value in the calculator."}
                      </MathText>
                    </p>
                    {solution.result?.row && (
                      <button
                        type="button"
                        className="pointButton"
                        onClick={() => {
                          select({
                            key: expressionsKey(solution.expressions),
                            row: solution.result!.row!,
                          });
                          if (onShowCalculator) onShowCalculator();
                          else window.dispatchEvent(new Event(SHOW_CALCULATOR_EVENT));
                        }}
                      >
                        Show in calculator <ArrowUpRight size={14} />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </>
      ) : solution.steps.length > 0 ? (
        <>
          <div className={styles.sectionHeading}>
            <h3>Walkthrough</h3>
            <span>
              {solution.steps.length}{" "}
              {solution.steps.length === 1 ? "step" : "steps"}
            </span>
          </div>
          <ol className={styles.steps}>
            {solution.steps.map((step, index) => (
              <li key={index}>
                <span
                  className={`${styles.stepNumber} stepIndicator`}
                  data-tutor-ignore
                >
                  {index + 1}
                </span>
                <p>
                  <MathText>{step}</MathText>
                </p>
              </li>
            ))}
          </ol>
        </>
      ) : pending ? (
        <>
          <div className={styles.sectionHeading}>
            <h3>Walkthrough</h3>
          </div>
          <div
            className={styles.skeletonLines}
            aria-hidden="true"
            data-testid="steps-skeleton"
          >
            <span className={styles.purposeShimmer} />
            <span className={styles.purposeShimmer} />
            <span
              className={`${styles.purposeShimmer} ${styles.shimmerShort}`}
            />
          </div>
        </>
      ) : null}
      {renderedSaveControl && (
        <div className={styles.saveRow}>
          {renderedSaveControl}
          <span>Return to this method later</span>
        </div>
      )}
      {gate.status !== "error" && (practiceControl ?? (tutorSource && tutorSource.kind !== "bank" && !pending && !failed && (
        <PracticeActions
          key={tutorSource.kind === "solve" ? `${tutorSource.cacheKey}:${tutorSource.methodId}` : tutorSource.problemId}
          source={tutorSource}
          techniqueName={solution.trick}
        />
      )))}
      {solution.choices && solution.choices.length > 0 && (
        <details className={styles.transcription}>
          <summary className="disclosureControl">Answer choices <ChevronDown size={16} /></summary>
          <ul className={styles.choiceList}>
            {solution.choices.map((choice) => (
              <li
                key={choice.label}
                className={
                  formattedAnswer.label === choice.label
                    ? styles.selectedChoice
                    : undefined
                }
              >
                <span className={styles.choiceLabel} data-tutor-ignore>
                  {choice.label}
                </span>
                <div>
                  <MathText>{choice.text}</MathText>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
      <details className={styles.transcription}>
        <summary className="disclosureControl">Question text <ChevronDown size={16} /></summary>
        <p>
          <MathText>{solution.question}</MathText>
        </p>
      </details>
      <span className={styles.srOnly} role="status">
        {copyStatus
          ? copyStatus.ok
            ? `Line ${copyStatus.row + 1} copied.`
            : "Clipboard is unavailable. Select the equation to copy it."
          : ""}
      </span>
      {tutor.enabled && <SelectionAskTutor tutor={tutor} containerRef={card} />}
    </div>
  );
}
