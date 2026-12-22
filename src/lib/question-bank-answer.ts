import type { QuestionBankQuestion } from "./question-bank-types";

/** Numeric-response entry supports decimals and simple fractions, never executable expressions. */
export function parseBankNumber(value: string): number | null {
  const clean = value.trim().replaceAll("−", "-").replace(/\s*\/\s*/g, "/");
  const number = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)";
  const match = clean.match(new RegExp(`^(${number})(?:/(${number}))?$`));
  if (!match) return null;
  const denominator = match[2] === undefined ? 1 : Number(match[2]);
  const result = Number(match[1]) / denominator;
  return denominator !== 0 && Number.isFinite(result) ? result : null;
}

export function gradeBankAnswer(question: Pick<QuestionBankQuestion, "answer" | "choices" | "numericTolerance">, answer: string): boolean {
  if (question.choices) return answer.trim() === question.answer;
  const actual = parseBankNumber(answer);
  const expected = parseBankNumber(question.answer);
  return actual !== null && expected !== null && Math.abs(actual - expected) <= (question.numericTolerance ?? 1e-8);
}
