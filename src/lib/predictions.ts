import type { QuestionBankQuestion } from "./question-bank-types";

export type PredictionSource = { title: string; url: string; frameworkOnly?: boolean };

/**
 * Written exactly like a question bank question (skill, hint, and a Desmos-first
 * solution with calculator rows), plus the forecast topic it practices and the
 * public page that named that topic.
 */
export type PredictionQuestion = Omit<QuestionBankQuestion, "provenance"> & {
  /** The forecast topic this question practices, for example "Quadratic vertices". */
  topic: string;
  source: PredictionSource;
};
export type PredictionSummary = Pick<PredictionQuestion, "id" | "title" | "topic" | "difficulty" | "skillId">;

/** One 22-question, 35-minute module. The name is historical: every saved attempt is keyed by it. */
export type PredictionForm = "mixed" | "advanced" | "mixed-2" | "advanced-2" | "drill-1" | "drill-2" | "mixed-3" | "advanced-3" | "mixed-4" | "advanced-4";
export type PredictionSectionId = "1" | "2" | "3" | "4";

export const PREDICTION_FORM_ORDER: readonly PredictionForm[] = ["mixed", "advanced", "mixed-2", "advanced-2", "drill-1", "drill-2", "mixed-3", "advanced-3", "mixed-4", "advanced-4"];

/**
 * `part` is the module's place in a full Math section: Module 1 is the standard
 * route and Module 2 is the harder one, so a section is scored like a hard-route test.
 */
export const PREDICTION_FORMS = {
  mixed: { title: "Mixed review", description: "Start with linear models and build up to systems, quadratics, and geometry.", section: "1", part: 1 },
  advanced: { title: "Advanced practice", description: "Work through parameter constraints, polynomial structure, and multi-step geometry.", section: "1", part: 2 },
  "mixed-2": { title: "Core skills", description: "Systems, function shifts, units, and the data and geometry skills that fill most of a module.", section: "2", part: 1 },
  "advanced-2": { title: "Stretch practice", description: "Harder systems, vertex and tangent problems, polynomial structure, and multi-step geometry.", section: "2", part: 2 },
  "drill-1": { title: "Standard route drill", description: "A single module at Module 1 difficulty, weighted toward medium questions across all four domains.", section: null, part: null },
  "drill-2": { title: "Hard route drill", description: "A single module at Module 2 difficulty, with mostly hard questions across all four domains.", section: null, part: null },
  "mixed-3": { title: "Patterns and models", description: "Connect linear rates, changes in scale and exponential growth.", section: "3", part: 1 },
  "advanced-3": { title: "Hidden relationships", description: "Find unknown coefficients and combine properties of lines and circles.", section: "3", part: 2 },
  "mixed-4": { title: "Equations and data", description: "Read data, compare functions and use geometry to solve for missing measures.", section: "4", part: 1 },
  "advanced-4": { title: "Constraints and roots", description: "Reason through constraints, repeated roots and proportional relationships.", section: "4", part: 2 },
} satisfies Record<PredictionForm, { title: string; description: string; section: PredictionSectionId | null; part: 1 | 2 | null }>;

/** Two modules back to back, like the Math half of a full practice test. */
export const PREDICTION_SECTIONS = {
  "1": { title: "Practice test 1", description: "A full Math section: a standard module followed by a hard one.", modules: ["mixed", "advanced"] },
  "2": { title: "Practice test 2", description: "A second full Math section with new questions in the same two-module order.", modules: ["mixed-2", "advanced-2"] },
  "3": { title: "Practice test 3", description: "Two timed modules on modeling, algebraic structure, data and geometry.", modules: ["mixed-3", "advanced-3"] },
  "4": { title: "Practice test 4", description: "Two timed modules on equations, data, geometry and advanced functions.", modules: ["mixed-4", "advanced-4"] },
} satisfies Record<PredictionSectionId, { title: string; description: string; modules: readonly [PredictionForm, PredictionForm] }>;

export const MODULE_MINUTES = 35;

export function isPredictionForm(value: unknown): value is PredictionForm {
  return typeof value === "string" && (PREDICTION_FORM_ORDER as readonly string[]).includes(value);
}

export function isPredictionSection(value: unknown): value is PredictionSectionId {
  return typeof value === "string" && Object.hasOwn(PREDICTION_SECTIONS, value);
}

/** Questions 1–44 belong to test 1 and 89–132 to standalone drills. */
export function paidTestPath(query: Pick<URLSearchParams, "get">): boolean {
  const section = query.get("section");
  const form = query.get("test");
  const question = query.get("question");
  if (isPredictionSection(section)) return section !== "1";
  if (isPredictionForm(form)) {
    const test = PREDICTION_FORMS[form].section;
    return test !== null && test !== "1";
  }
  if (!question || !/^dec-\d{2,3}$/.test(question)) return false;
  const n = Number(question.slice(4));
  return (n >= 45 && n <= 88) || (n >= 133 && n <= 220);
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
