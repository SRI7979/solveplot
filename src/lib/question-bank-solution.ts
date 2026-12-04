import { parseBankNumber } from "./question-bank-answer";
import type { QuestionBankQuestion } from "./question-bank-types";
import { MAX_EXPRESSIONS, type Solution, type SolutionResult } from "./solver-schema";

/** Adapt authored bank content to the solver UI without generating or rewriting it. */
export function bankSolverSolution(question: Omit<QuestionBankQuestion, "provenance">): Solution {
  const authored = question.solution;
  const choices = question.choices?.map((text, index) => ({
    label: String.fromCharCode(65 + index),
    text,
  })) ?? null;
  const numericAnswer = parseBankNumber(question.answer);
  const audit = authored.audit;
  const tolerance = question.numericTolerance ?? 1e-8;
  let result: SolutionResult | null = null;

  // An authored scalar audit can identify an expected readout, but it is not
  // live engine verification. Graph coordinates and lists cannot stand in for
  // a scalar evaluation merely because the question's answer is numeric.
  if (
    authored.kind === "desmos" && audit &&
    typeof audit.value === "number" && Number.isFinite(audit.value) &&
    numericAnswer !== null && Number.isFinite(tolerance) && tolerance >= 0 &&
    Math.abs(audit.value - numericAnswer) <= tolerance &&
    Number.isInteger(audit.row) && audit.row >= 1 &&
    audit.row <= MAX_EXPRESSIONS && audit.row <= authored.rows.length &&
    authored.rows[audit.row - 1].latex.trim().length > 0
  ) {
    result = {
      type: "numeric",
      row: audit.row,
      relatedRows: [],
      value: audit.value,
      listIndex: null,
      answerFrom: "value",
      choiceLabel: choices?.find(choice => choice.text === question.answer)?.label ?? null,
      detail: `Read the value beside calculator line ${audit.row}.`,
    };
  }

  return {
    status: "solved",
    question: question.prompt,
    choices,
    structure: null,
    trick: question.title,
    answer: question.answer,
    method: authored.kind === "desmos" ? "desmos" : "mental_math",
    why: authored.idea,
    handMath: authored.mathRequired,
    steps: authored.kind === "conceptual" ? [authored.readResult] : [],
    readAnswer: authored.readResult,
    expressions: authored.rows.map(row => ({ latex: row.latex, purpose: row.explanation })),
    result,
    answerState: null,
    parameters: [],
    conditionType: null,
    distinguishes: null,
    graphBounds: authored.graphBounds ? { ...authored.graphBounds } : null,
    clarification: null,
  };
}
