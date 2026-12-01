import type { BankDifficulty } from "./question-bank-types";

export type PredictionSource = { title: string; url: string };
export type PredictionQuestion = {
  id: string;
  title: string;
  topic: string;
  difficulty: BankDifficulty;
  source: PredictionSource;
  prompt: string;
  choices?: string[];
  answer: string;
  numericTolerance?: number;
  solution: string;
};
export type PredictionSummary = Pick<PredictionQuestion, "id" | "title" | "topic" | "difficulty">;
export type PredictionForm = "mixed" | "advanced";

export const PREDICTION_FORMS = {
  mixed: { title: "Mixed review", description: "Start with linear models and build up to systems, quadratics, and geometry." },
  advanced: { title: "Advanced practice", description: "Work through parameter constraints, polynomial structure, and multi-step geometry." },
} satisfies Record<PredictionForm, {title: string; description: string}>;

export const MODULE_MINUTES = 35;

export function isPredictionForm(value: unknown): value is PredictionForm {
  return value === "mixed" || value === "advanced";
}
