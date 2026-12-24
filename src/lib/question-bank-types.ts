export type BankDifficulty = "Easy" | "Medium" | "Hard";
export type BankDomain = "Algebra" | "Advanced Math" | "Problem-Solving and Data Analysis" | "Geometry and Trigonometry";
export type BankSkill = { id: string; title: string; domain: BankDomain };
export const BANK_QUESTION_IDS = Array.from({ length: 282 }, (_, index) => `qb-${String(index + 1).padStart(3, "0")}`);

export type QuestionBankQuestion = {
  id: string;
  title: string;
  skillId: string;
  difficulty: BankDifficulty;
  prompt: string;
  choices?: string[];
  /** The answer value or complete choice text, never an answer-choice index. */
  answer: string;
  numericTolerance?: number;
  hint: string;
  solution: {
    kind: "desmos" | "conceptual";
    idea: string;
    mathRequired: string;
    mathSolution: string;
    rows: { latex: string; explanation: string }[];
    readResult: string;
    graphBounds?: { left: number; right: number; bottom: number; top: number };
    /** A numeric readout to check against the real engine, using 1-based rows. */
    audit?: { row: number; value: number | number[] };
  };
  provenance: {
    kind: "original";
    author: "SolvePlot";
    batch: "batch-1" | "batch-2" | "batch-3" | "batch-4" | "batch-5";
    /** Public references used for skill coverage, not a license or source answer key. */
    references?: { url: string; title: string; usage: "skill-reference" }[];
    reviewStatus: "pending-user-review";
  };
};

export type BankQuestionSummary = Pick<QuestionBankQuestion, "id" | "title" | "skillId" | "difficulty">;
