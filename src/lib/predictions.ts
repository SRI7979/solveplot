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

/** The administration this section is built around (a Saturday). */
export const TEST_DAY = { year: 2026, month: 12, day: 5, weekday: "Saturday" } as const;

/**
 * Whole calendar days from `now` to test day, counted on the New York calendar
 * the release notes already use. Zero on test day, negative once it has passed.
 */
export function daysUntilTestDay(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
  const today = Date.UTC(part("year"), part("month") - 1, part("day"));
  return Math.round((Date.UTC(TEST_DAY.year, TEST_DAY.month - 1, TEST_DAY.day) - today) / 86_400_000);
}

/** Empty once the date has passed, so nothing stale is shown. */
export function countdownLabel(days: number): string {
  return days > 1 ? days + " days away" : days === 1 ? "Tomorrow" : days === 0 ? "Test day" : "";
}
