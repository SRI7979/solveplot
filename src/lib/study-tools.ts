import { englishQuestions, type EnglishQuestion, type ReadingTable } from "../content/english";
import { BANK_SKILLS } from "./question-bank-skills";
import type { QuestionBankQuestion } from "./question-bank-types";
export const tools = {
  rush: [
    "Question rush",
    "Choose a pace and race the clock. Build a streak with consecutive correct answers.",
    "gold",
    "tests",
  ],
  challenge: [
    "Challenge bank",
    "Take on the toughest problems in Math and Reading and Writing.",
    "violet",
    "bank",
  ],
  sets: ["Custom practice", "Choose a subject, skill and difficulty to build your own set.", "azure", "bank"],
  adaptive: [
    "Adaptive practice",
    "Try two short modules. Your first six answers set the difficulty of the next six.",
    "coral",
    "tests",
  ],
  sheets: ["Cheat sheets", "Keep the most useful rules and shortcuts close by.", "lagoon", "tricks"],
  analysis: [
    "Practice analysis",
    "Find patterns in your answers and decide what to review next.",
    "azure",
    "progress",
  ],
  mistakes: [
    "Mistake notebook",
    "Revisit missed questions, record what went wrong and schedule a retry.",
    "rose",
    "tricks",
  ],
  cards: [
    "My flashcards",
    "Turn a tricky formula or unfamiliar word into a personal review deck.",
    "iris",
    "english",
  ],
} as const;
export type Tool = keyof typeof tools;
export type Item = {
  id: string;
  subject: "Math" | "English";
  skill: string;
  difficulty: string;
  prompt: string;
  answer: string;
  why: string;
  choices?: string[];
  passage?: string;
  table?: ReadingTable;
  numericTolerance?: number;
  method?: string;
  hint?: string;
};
export type Score = {
  subject: string;
  right: number;
  total: number;
  best: number;
  seconds?: number;
  level?: string;
  stars?: number;
  at: string;
};

// Earlier scores were saved before the time and level selectors existed.
export const defaultRush = { seconds: 300, level: "All levels" };
export function rushOptions(pool: Item[], scores: Score[], seconds: number, level: string) {
  return {
    questions: level === "All levels" ? pool : pool.filter((q) => q.difficulty === level),
    scores: scores.filter(
      (score) =>
        (score.seconds ?? defaultRush.seconds) === seconds && (score.level ?? defaultRush.level) === level,
    ),
  };
}

// The round clock is a hard deadline. The per-question pace is a soft
// target, so a slow correct answer always earns credit.
export function rushStars(result: Pick<Result, "correct" | "seconds">, pace: number) {
  if (!result.correct) return 0;
  const elapsed = result.seconds ?? Infinity;
  return elapsed <= pace ? 3 : elapsed <= pace * 1.5 ? 2 : 1;
}

export function mathItem(q: Omit<QuestionBankQuestion, "provenance">): Item {
  return {
    id: q.id,
    subject: "Math",
    skill: BANK_SKILLS.find((x) => x.id === q.skillId)!.title,
    difficulty: q.difficulty,
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    why: q.solution.mathSolution,
    hint: q.hint,
    numericTolerance: q.numericTolerance,
    method:
      q.solution.kind === "desmos"
        ? [q.solution.idea, ...q.solution.rows.map((r) => r.explanation), q.solution.readResult].join(" ")
        : undefined,
  };
}
export const readingItem = (q: EnglishQuestion): Item => ({
  subject: "English",
  id: q.id,
  skill: q.skill,
  difficulty: q.difficulty,
  passage: q.passage,
  table: q.table,
  prompt: q.prompt,
  answer: q.choices[q.correct],
  choices: q.choices,
  why: q.explanation,
  hint: q.hint,
});
export const readingItems = englishQuestions.map(readingItem);
// Original numeric variants. Keep ids stable for notebook entries.
export function variants(): Item[] {
  const pool: Item[] = [];
  for (let n = 2; n <= 9; n++) {
    function add(
      skill: string,
      difficulty: string,
      prompt: string,
      result: number,
      why: string,
      method?: string,
    ) {
      pool.push({
        id: "variant-" + pool.length,
        subject: "Math",
        skill,
        difficulty,
        prompt,
        answer: String(result),
        why,
        method,
      });
    }
    add(
      "Linear equations",
      "Easy",
      `A bike rental costs $8 plus $${n} per hour. The total was $${8 + n * (n + 1)}. How many hours was the bike rented?`,
      n + 1,
      `Subtract the $8 fee and divide the remaining $${n * (n + 1)} by ${n}.`,
      `In Desmos, enter 8 + ${n}x = ${8 + n * (n + 1)} and read the x-intercept.`,
    );
    add(
      "Percent change",
      "Easy",
      `A team collected ${n * 100} cans. The following week they collected 15% more. What was the new total?`,
      115 * n,
      `Multiply ${n * 100} by 1.15 to get ${115 * n}.`,
    );
    add(
      "Systems",
      "Medium",
      `If ${n}x + y = ${n * (n + 3) + 4} and y = x − ${n - 1}, what is the value of x + y?`,
      n + 7,
      `Substitution gives ${n + 1}x = ${(n + 1) * (n + 3)}, so x = ${n + 3} and y = 4. Add the coordinates.`,
      `Graph both lines. Select their intersection at (${n + 3}, 4) and add its coordinates.`,
    );
    add(
      "Quadratics",
      "Medium",
      `The function h(t) = −t² + ${2 * n}t + 7 models a height in meters for t ≥ 0 until landing. What is its maximum height?`,
      n * n + 7,
      `Complete the square to get −(t − ${n})² + ${n * n + 7}. The squared term is zero at the maximum.`,
      `Graph y = −x² + ${2 * n}x + 7. Read the y-coordinate at the vertex.`,
    );
    add(
      "Quadratics",
      "Hard",
      `The line y = ${n}x + b intersects the parabola y = x² − ${n + 2}x + 8 at exactly one point. What is b?`,
      8 - (n + 1) ** 2,
      `Set the expressions equal. The equation becomes (x − ${n + 1})² = b − 8 + ${(n + 1) ** 2}. One real solution requires the right side to equal zero.`,
      `Graph y = x² − ${2 * n + 2}x + 8. Its minimum y-value is the only horizontal level b with one intersection.`,
    );
    add(
      "Percent change",
      "Hard",
      `A store raises a price by 25% and then cuts the new price by 12%. The final price is $${110 * n}. What was the original price in dollars?`,
      100 * n,
      `The combined multiplier is 1.25 × 0.88 = 1.10. Divide ${110 * n} by 1.10.`,
      `Enter 1.25(0.88)x = ${110 * n} in Desmos and read x.`,
    );
  }
  return pool;
}
export function shuffle<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function secondModule(pool: Item[], used: Item[], correct: number) {
  const level = correct >= 4 ? "Hard" : "Easy";
  return shuffle(pool.filter((q) => !used.some((u) => u.id === q.id)))
    .sort((a, b) => Number(b.difficulty === level) - Number(a.difficulty === level))
    .slice(0, 6);
}
export type Result = {
  id: string;
  correct: boolean;
  at: string;
  seconds?: number;
  given?: string;
  mode?: string;
};
export function summarize(pool: Pick<Item, "id" | "subject" | "skill">[], events: Result[]) {
  const skills = new Map<
    string,
    { name: string; subject: string; right: number; total: number; id: string }
  >();
  const index = new Map(pool.map((q) => [q.id, q]));
  for (const e of events) {
    const q = index.get(e.id);
    if (!q) continue;
    const row = skills.get(q.skill) ?? { name: q.skill, subject: q.subject, right: 0, total: 0, id: q.id };
    row.total++;
    if (e.correct) row.right++;
    else row.id = q.id;
    skills.set(q.skill, row);
  }
  return [...skills.values()].sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total);
}
