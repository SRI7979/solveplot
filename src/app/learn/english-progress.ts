import {
  englishGroups,
  englishUnits,
  type EnglishUnit,
} from "@/content/english-lessons";

export type EnglishAttempt = {
  choice?: number;
  hint?: boolean;
  assisted?: boolean;
  phrase?: string;
  checked?: boolean;
  wrong?: boolean;
  misses?: number;
  revealed?: boolean;
};
export type EnglishEntry = {
  step: number;
  explored?: boolean;
  answers: EnglishAttempt[];
  updatedAt: number;
  best?: number;
  firstTry?: number;
  finished?: boolean;
};
export type EnglishProgress = Record<string, EnglishEntry | undefined>;
export const emptyEntry: EnglishEntry = { step: 0, answers: [], updatedAt: 0 };
export const progressKey = "english-lessons";

// The original draft schema used step 0 for the first passage. The explorer
// precedes that passage without changing any saved question or answer indexes.
export function readSlide(unit: EnglishUnit, entry: EnglishEntry) {
  const explored =
    entry.explored ?? (entry.answers.length > 0 || entry.step > 0);
  const offset = unit.checkpoint ? 0 : 2;
  const slide = unit.checkpoint ? entry.step : explored ? entry.step + 1 : 0;
  return {
    slide,
    total: unit.questions.length + offset,
    intro: !unit.checkpoint && slide === 0,
    pick: !unit.checkpoint && slide === 1,
    index: Math.max(0, slide - offset),
  };
}

export function moveToSlide(
  unit: EnglishUnit,
  entry: EnglishEntry,
  position: number,
): EnglishEntry {
  return {
    ...entry,
    explored: position > 0,
    step: Math.max(0, position - (unit.checkpoint ? 0 : 1)),
  };
}

export function checkAnswer(
  attempt: EnglishAttempt,
  correct: number,
): EnglishAttempt {
  if (attempt.checked || attempt.choice === undefined) return attempt;
  return attempt.choice === correct
    ? { ...attempt, checked: true, wrong: false }
    : { ...attempt, wrong: true, misses: (attempt.misses ?? 0) + 1 };
}

export function score(
  unit: EnglishUnit,
  entry: EnglishEntry,
  withoutHints = false,
) {
  return unit.questions.filter((q, i) => {
    const attempt = entry.answers[i];
    return (
      attempt?.checked &&
      !attempt.misses &&
      !attempt.revealed &&
      attempt.choice === q.correct &&
      (!withoutHints || !attempt.assisted)
    );
  }).length;
}

export function complete(unit: EnglishUnit, entry: EnglishEntry) {
  if (!unit.questions.every((_, i) => entry.answers[i]?.checked)) return entry;
  return {
    ...entry,
    finished: true,
    best: Math.max(entry.best ?? 0, score(unit, entry)),
    firstTry: entry.firstTry ?? score(unit, entry, true),
  };
}

export function suggest(progress: EnglishProgress) {
  const recent = englishUnits
    .filter(({ slug }) => progress[slug] && !progress[slug]?.finished)
    .sort(
      (a, b) =>
        (progress[b.slug]?.updatedAt ?? 0) - (progress[a.slug]?.updatedAt ?? 0),
    )[0];
  const next =
    recent ??
    englishUnits.find((u) => progress[u.slug]?.best === undefined) ??
    englishUnits[0];
  const finished = progress[next.slug]?.best !== undefined;
  const action = recent
    ? "Continue"
    : finished
      ? "Review lesson"
      : next.checkpoint
        ? "Try checkpoint"
        : "Start lesson";
  const label = recent
    ? next.checkpoint
      ? "Resume checkpoint"
      : "Resume lesson"
    : finished
      ? "All lessons complete"
      : next.checkpoint
        ? "Next checkpoint"
        : next === englishUnits[0]
          ? "First lesson"
          : "Up next";
  return { next, action, label };
}

export function report(progress: EnglishProgress) {
  let firstTry = 0,
    scoredQuestions = 0;
  const lessons: Record<string, boolean> = {};
  const checkpoints: Record<string, { total: number; correct: number }> = {};
  for (const group of englishGroups) {
    for (const lesson of group.lessons) {
      const result = progress[lesson.slug];
      if (result?.best !== undefined) {
        lessons[lesson.slug] = true;
        firstTry += result.firstTry ?? 0;
        scoredQuestions += lesson.questions.length;
      }
    }
    const best = progress[group.checkpoint.slug]?.best;
    if (best !== undefined)
      checkpoints[group.id] = {
        total: group.checkpoint.questions.length,
        correct: best,
      };
  }
  return { progress: { lessons, checkpoints }, firstTry, scoredQuestions };
}
