import { sheetPath } from "./preview-files";
import { caps, counts, type Sample, type Metric } from "./simulation";
import { paidTestPath } from "../predictions";
import { tutorCooldown } from "./preview";

export const tools = {
  rush: [
    "plus",
    "Question rush",
    "Race the clock and review your answers after each run.",
  ],
  mistakes: [
    "plus",
    "Mistake notebook",
    "Keep track of missed questions and practice them again.",
  ],
  tests: [
    "plus",
    "More practice tests",
    "Try the first test for free. Plus includes all four timed Math tests.",
  ],
  finals: [
    "plus",
    "Final tests",
    "Check everything you learned in Desmos, SAT Math and English.",
  ],
  vocabulary: [
    "plus",
    "Vocabulary sets",
    "Save words to your own set and practice them together.",
  ],
  sets: [
    "monthly",
    "Custom practice",
    "Build a set by subject, difficulty and skill.",
  ],
  lessons: [
    "plus",
    "All lessons",
    "Continue through every Math, English and Desmos lesson and checkpoint.",
  ],
  analysis: [
    "plus",
    "Practice analysis",
    "See which skills are costing you points and what to practice next.",
  ],
  planner: [
    "plus",
    "Adaptive review",
    "Build your week around missed questions and unfinished practice.",
  ],
  advanced: [
    "plus",
    "Advanced Tutor",
    "Try 10 advanced messages a day with Plus or 100 with Pro.",
  ],
  sheets: [
    "monthly",
    "Printable cheat sheets",
    "Get printable topic guides with worked examples and Desmos shortcuts.",
  ],
  challenge: [
    "monthly",
    "Challenge bank",
    "Practice the toughest Math and Reading and Writing questions.",
  ],
  adaptive: [
    "monthly",
    "Adaptive practice",
    "Try a second module matched to your first six answers.",
  ],
  cards: [
    "monthly",
    "Personal flashcards",
    "Build your own deck of formulas and vocabulary.",
  ],
  remix: [
    "monthly",
    "Question Remix",
    "Practice the same skill with a fresh version of the question.",
  ],
  retries: [
    "monthly",
    "Scheduled retries",
    "Schedule another attempt in one, three or seven days.",
  ],
  spaced: [
    "monthly",
    "Spaced vocabulary review",
    "Review words right when they’re due. Regular flashcards are still available.",
  ],
} as const;
export type Feature = keyof typeof tools;
const routes: Record<string, Feature> = {
  "/question-bank/analytics": "analysis",
  "/study/analysis": "analysis",
  "/study/sets": "sets",
  "/study/rush": "rush",
  "/study/mistakes": "mistakes",
  "/study/cards": "cards",
  "/study/challenge": "challenge",
  "/study/adaptive": "adaptive",
};
const first = new Set([
  "/learn/introduction-to-desmos",
  "/learn/linear-equations",
  "/learn/english/central-ideas",
]);
// First tile in the Reading and Writing group, independent of search order.
export const sampleSheet = "modifiers";
export function routeFeature(
  path: string,
  query?: Pick<URLSearchParams, "get">,
): Feature | undefined {
  let key = path.replace(/\/+$/, "");
  try {
    key = decodeURIComponent(key);
  } catch {
    return;
  }
  if (key === "/study/sheets" && query?.get("upgrade") === "sheets")
    return "sheets";
  if (key === "/login" && query) {
    const next = query.get("next");
    if (next && /^\/(practice-tests|predictions)\?/.test(next)) {
      const dest = new URL(next, "http://localhost");
      return routeFeature(dest.pathname, dest.searchParams);
    }
  }
  if (
    (key === "/practice-tests" || key === "/predictions") &&
    query &&
    paidTestPath(query)
  )
    return "tests";
  if (key === "/study/sets" && query?.get("question")) {
    if (query instanceof URLSearchParams && query.getAll("question").length !== 1) return "sets";
    const id = query.get("question")!;
    return id.startsWith("challenge-m-") || id.startsWith("crw")
      ? "challenge"
      : "mistakes";
  }
  if (key.startsWith("/learn/final/")) return "finals";
  if (key.startsWith("/learn/") && !first.has(key)) return "lessons";
  if (sheetPath(key) === "paid") return "sheets";
  return Object.hasOwn(routes, key) ? routes[key] : undefined;
}
export function locked(state: Pick<Sample, "plan"> | null, feature: Feature) {
  return (
    !!state &&
    (state.plan === "free" ||
      (state.plan === "plus" && tools[feature][0] === "monthly"))
  );
}
export function limit(state: Sample, kind: Metric, now: number) {
  const cap = caps(state.plan),
    used = counts(state, now);
  if (kind === "advanced" && !cap.advanced)
    return { feature: "advanced" as const };
  // Live accounts use the database reset times, even after a plan change.
  if (state.slots) {
    const { solves = 0, daily = 0, advanced = 0, rate = 0 } = state.slots;
    if (kind === "solves")
      return solves > now
        ? { metric: kind, max: cap.solves, reset: solves }
        : undefined;
    if (daily > now && cap.replies !== null)
      return { metric: "replies" as const, max: cap.replies, reset: daily };
    if (rate > now) return { metric: "rate" as const, max: 10, reset: rate };
    if (kind === "advanced" && advanced > now)
      return { metric: kind, max: cap.advanced, reset: advanced };
    return;
  }
  const metric =
    kind === "advanced" && used.replies >= (cap.replies ?? Infinity)
      ? "replies"
      : kind;
  const max = cap[metric];
  if (max !== null && used[metric] >= max) {
    const first = state.usage.filter(
      (e) =>
        e.at > now - 86400000 &&
        (e.kind === metric || (metric === "replies" && e.kind === "advanced")),
    )[used[metric] - max];
    return { metric, max, reset: (first?.at ?? now) + 86400000 };
  }
  if (kind !== "solves" && cap.replies === null) {
    const wait = tutorCooldown(
      state.usage.filter((e) => e.kind !== "solves").map((e) => e.at),
      now,
    );
    if (wait)
      return { metric: "rate" as const, max: cap.perMinute, reset: now + wait };
  }
}
