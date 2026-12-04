import type { PredictionQuestion, PredictionSource } from "../lib/predictions";
import type { BankDifficulty } from "../lib/question-bank-types";

// Public pages that named each forecast topic. They identify a skill, not an answer key.
export const strategic: PredictionSource = { title: "Strategic Test Prep · December forecast", url: "https://www.strategictestprep.com/post/december-sat-predictions-2026-10-question-types-to-review-before-test-day" };
export const testAdvantage: PredictionSource = { title: "The Test Advantage · December math forecast", url: "https://thetestadvantage.com/blog/december-2026-sat-math-prediction" };
export const prepGenix: PredictionSource = { title: "PrepGenix · December domain coverage", url: "https://prepgenix.com/blog/december-2026-sat-predictions/" };
export function regressify(id: string): PredictionSource {
  return { title: "Regressify · " + id, url: "https://regressify.lol/question-bank/?question=" + id };
}

const LEVELS = { E: "Easy", M: "Medium", H: "Hard" } as const satisfies Record<string, BankDifficulty>;

/** A calculator row: what to type, then why that entry answers the question. */
type Row = readonly [latex: string, explanation: string];

type Spec = {
  id: string;
  title: string;
  /** A question bank skill id, which fixes the domain. */
  skill: string;
  level: keyof typeof LEVELS;
  /** The December forecast topic this practices. */
  topic: string;
  source: PredictionSource;
  prompt: string;
  choices?: readonly string[];
  answer: string;
  tolerance?: number;
  /** Same as `tolerance`, under the name the question bank uses. */
  numericTolerance?: number;
  hint: string;
  idea: string;
  /** What the student must still know or do by hand. */
  math: string;
  mathSolution: string;
  rows: readonly Row[];
  read: string;
  /** The 1-based row whose readout is checked, and the value or values it should show. */
  audit?: readonly [row: number, value: number | readonly number[]];
  /** Initial graph window, for methods that are read from a graph. */
  bounds?: readonly [left: number, right: number, bottom: number, top: number];
  /** True when Desmos offers no meaningful shortcut. */
  conceptual?: boolean;
};

/** Writes a question the way the question bank does: skill, hint, and a Desmos-first solution. */
export function pq(spec: Spec): PredictionQuestion {
  const { audit, bounds } = spec;
  return {
    id: spec.id,
    title: spec.title,
    skillId: spec.skill,
    difficulty: LEVELS[spec.level],
    topic: spec.topic,
    source: spec.source,
    prompt: spec.prompt,
    ...(spec.choices ? { choices: [...spec.choices] } : {}),
    answer: spec.answer,
    ...((spec.numericTolerance ?? spec.tolerance) === undefined ? {} : { numericTolerance: spec.numericTolerance ?? spec.tolerance }),
    hint: spec.hint,
    solution: {
      kind: spec.conceptual ? "conceptual" : "desmos",
      idea: spec.idea,
      mathRequired: spec.math,
      mathSolution: spec.mathSolution,
      rows: spec.rows.map(([latex, explanation]) => ({ latex, explanation })),
      readResult: spec.read,
      ...(audit ? { audit: { row: audit[0], value: typeof audit[1] === "number" ? audit[1] : [...audit[1]] } } : {}),
      ...(bounds ? { graphBounds: { left: bounds[0], right: bounds[1], bottom: bounds[2], top: bounds[3] } } : {}),
    },
  };
}
