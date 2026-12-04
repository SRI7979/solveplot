import { BANK_QUESTIONS } from "../content/question-bank";
import type { TutorContext } from "./tutor";

/** Resolve authenticated practice questions by ID using only the server's authored content. */
export async function getBankTutorContext(questionId: string): Promise<TutorContext | null> {
  const questions = questionId.startsWith("dec-")
    ? (await import("../content/december-predictions")).DECEMBER_QUESTIONS
    : BANK_QUESTIONS;
  const question = questions.find(item => item.id === questionId);
  if (!question) return null;
  return {
    question: question.prompt,
    choices: question.choices?.map((text, index) => ({ label: String.fromCharCode(65 + index), text })) ?? null,
    structure: question.title,
    techniqueId: null,
    techniqueName: question.solution.kind === "desmos" ? "SolvePlot Desmos solution" : "Conceptual reasoning",
    answer: question.answer,
    rows: question.solution.rows.map(row => ({ latex: row.latex, purpose: row.explanation, slider: null })),
    why: question.solution.idea,
    readAnswer: question.solution.readResult,
    steps: [question.solution.mathRequired, question.solution.mathSolution],
    cacheKey: null,
    problemId: null,
  };
}
