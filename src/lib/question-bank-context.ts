import type { QuestionBankQuestion } from "./question-bank-types";
import type { TutorContext } from "./tutor";

/** Only call with a question read from the server catalog, never a request body. */
export function bankTutorContext(question: QuestionBankQuestion): TutorContext {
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
    steps: [question.solution.mathRequired],
    cacheKey: null,
    problemId: null,
  };
}
