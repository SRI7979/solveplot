// Proposed allowances for pricing review only. Never consulted by request handlers.
export const daily = {
  free: { solves: 1, replies: 3, advanced: 0 },
  plus: { solves: 35, replies: 100, advanced: 10 },
  monthly: { solves: 100, replies: null, advanced: 100, perMinute: 10 },
} as const;
export const extraTools = [
  "Custom practice sets",
  "All printable cheat sheets",
  "Challenge bank for hard SAT questions",
  "Spaced vocabulary review",
  "Adaptive practice that adjusts after six answers",
  "Question Remix for a second try with a similar problem",
  "Scheduled retries for missed questions",
  "Personal flashcard decks for formulas and vocabulary",
];

// Evaluate against a snapshot of previously accepted messages. Preview only.
// The launch version needs an atomic per-account reservation in the server store.
export function tutorCooldown(sentAtMs: readonly number[], nowMs: number) {
  const recent = sentAtMs.filter((time) => time <= nowMs && time > nowMs - 60_000).sort((a, b) => b - a);
  const oldest = recent[daily.monthly.perMinute - 1];
  return oldest === undefined ? 0 : oldest + 60_000 - nowMs;
}
