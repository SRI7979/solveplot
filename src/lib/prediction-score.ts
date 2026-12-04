import { BANK_SKILLS } from "./question-bank-skills";
import { gradeBankAnswer } from "./question-bank-answer";
import type { BankDifficulty, BankDomain } from "./question-bank-types";
import type { PredictionQuestion } from "./predictions";

export type Outcome = "correct" | "incorrect" | "unanswered";

/**
 * Practice estimates, not official scores. Each module is worth 100 to 400 points in
 * proportion to the questions answered correctly, so two modules add up to the familiar
 * 200 to 800 Math range. College Board converts raw scores with equating that it does
 * not publish, so treat these as a guide to where you stand.
 */
export const MODULE_FLOOR = 100;
export const MODULE_CEILING = 400;

export const DOMAINS: readonly BankDomain[] = ["Algebra", "Advanced Math", "Problem-Solving and Data Analysis", "Geometry and Trigonometry"];
export const DOMAIN_SHORT: Record<BankDomain, string> = {
  Algebra: "Algebra",
  "Advanced Math": "Advanced Math",
  "Problem-Solving and Data Analysis": "Data analysis",
  "Geometry and Trigonometry": "Geometry and trig",
};

const DOMAIN_OF = new Map<string, BankDomain>(BANK_SKILLS.map(skill => [skill.id, skill.domain]));

export function domainOf(question: Pick<PredictionQuestion, "skillId">): BankDomain {
  const domain = DOMAIN_OF.get(question.skillId);
  if (!domain) throw new Error("Unknown skill: " + question.skillId);
  return domain;
}

export function outcomeOf(question: PredictionQuestion, answer: string): Outcome {
  return gradeBankAnswer(question, answer) ? "correct" : answer.trim() ? "incorrect" : "unanswered";
}

const nearestTen = (value: number) => Math.round(value / 10) * 10;

/** 100 to 400, in steps of 10. */
export function moduleScore(correct: number, total: number): number {
  if (total <= 0) return MODULE_FLOOR;
  return nearestTen(MODULE_FLOOR + (MODULE_CEILING - MODULE_FLOOR) * Math.min(correct, total) / total);
}

/** 200 to 800: the two module scores added together. */
export function sectionScore(first: number, second: number): number {
  return first + second;
}

export type Lean = "strength" | "steady" | "focus";
export type DomainLine = {
  domain: BankDomain;
  label: string;
  total: number;
  correct: number;
  accuracy: number;
  /** Points this domain contributed, at the module's rate per question. */
  earned: number;
  /** Points left on the table in this domain. */
  missed: number;
  lean: Lean;
};

export function leanFor(accuracy: number): Lean {
  return accuracy >= 0.8 ? "strength" : accuracy >= 0.55 ? "steady" : "focus";
}

/**
 * Sorts every question into its domain and prices it: a question in a module of N questions
 * is worth (400 - 100) / N points, so the lines add up to the score range actually in play.
 */
export function domainBreakdown(modules: { questions: PredictionQuestion[]; outcomes: Outcome[] }[]): DomainLine[] {
  const lines = DOMAINS.map(domain => ({ domain, label: DOMAIN_SHORT[domain], total: 0, correct: 0, earned: 0, missed: 0 }));
  for (const { questions, outcomes } of modules) {
    const worth = (MODULE_CEILING - MODULE_FLOOR) / questions.length;
    questions.forEach((question, index) => {
      const line = lines[DOMAINS.indexOf(domainOf(question))];
      line.total += 1;
      if (outcomes[index] === "correct") { line.correct += 1; line.earned += worth; } else line.missed += worth;
    });
  }
  return lines.filter(line => line.total > 0).map(line => {
    const accuracy = line.correct / line.total;
    return { ...line, accuracy, earned: Math.round(line.earned), missed: Math.round(line.missed), lean: leanFor(accuracy) };
  });
}

/** The domain carrying the score and the one that cost the most, or null when there is nothing to say. */
export function leaning(lines: DomainLine[]): { carried: DomainLine | null; heldBack: DomainLine | null } {
  const best = [...lines].sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)[0] ?? null;
  const worst = [...lines].sort((a, b) => b.missed - a.missed || a.accuracy - b.accuracy)[0] ?? null;
  const carried = best && best.correct > 0 ? best : null;
  return { carried, heldBack: worst && worst.missed > 0 && worst !== carried ? worst : null };
}

/** Whole seconds spent, never more than the module allows. Older saved attempts have no finish time. */
export function secondsUsed(deadline: number, finishedAt: number | undefined, minutes: number): number | null {
  if (finishedAt === undefined) return null;
  return Math.max(0, Math.min(minutes * 60, Math.round((finishedAt - (deadline - minutes * 60_000)) / 1000)));
}

export type ModuleResult = {
  outcomes: Outcome[];
  correct: number;
  incorrect: number;
  unanswered: number;
  total: number;
  /** 100 to 400 for this module. */
  score: number;
  /** Whole seconds spent, or null for an attempt saved before finish times were kept. */
  seconds: number | null;
  byDifficulty: Record<BankDifficulty, { correct: number; total: number }>;
};

/** Grades one finished module: every outcome, the tallies, the 100 to 400 score and the time spent. */
export function summarizeModule(
  questions: PredictionQuestion[],
  attempt: { answers: Record<string, string>; deadline: number; finishedAt?: number },
  minutes: number,
): ModuleResult {
  const outcomes = questions.map(question => outcomeOf(question, attempt.answers[question.id] ?? ""));
  const count = (outcome: Outcome) => outcomes.filter(item => item === outcome).length;
  const byDifficulty: ModuleResult["byDifficulty"] = { Easy: { correct: 0, total: 0 }, Medium: { correct: 0, total: 0 }, Hard: { correct: 0, total: 0 } };
  questions.forEach((question, index) => {
    byDifficulty[question.difficulty].total += 1;
    if (outcomes[index] === "correct") byDifficulty[question.difficulty].correct += 1;
  });
  return {
    outcomes, correct: count("correct"), incorrect: count("incorrect"), unanswered: count("unanswered"), total: questions.length,
    score: moduleScore(count("correct"), questions.length),
    seconds: secondsUsed(attempt.deadline, attempt.finishedAt, minutes),
    byDifficulty,
  };
}

export type SectionResult = {
  /** 200 to 800: the two module scores added together. */
  score: number;
  correct: number;
  total: number;
  seconds: number | null;
  lines: DomainLine[];
  lean: ReturnType<typeof leaning>;
};

/** Combines two graded modules into one Math section score with its domain breakdown. */
export function summarizeSection(
  parts: { questions: PredictionQuestion[]; result: ModuleResult }[],
): SectionResult {
  const lines = domainBreakdown(parts.map(part => ({ questions: part.questions, outcomes: part.result.outcomes })));
  const seconds = parts.every(part => part.result.seconds !== null) ? parts.reduce((sum, part) => sum + (part.result.seconds ?? 0), 0) : null;
  return {
    score: parts.reduce((sum, part) => sum + part.result.score, 0),
    correct: parts.reduce((sum, part) => sum + part.result.correct, 0),
    total: parts.reduce((sum, part) => sum + part.result.total, 0),
    seconds, lines, lean: leaning(lines),
  };
}
