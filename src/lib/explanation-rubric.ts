/**
 * A deterministic, offline rubric for explanation quality, used by the eval
 * harness (and its tests) to compare prompt versions. It does not reject
 * anything in production: a heuristic grader that rejected valid teaching
 * would turn good solves into extra model calls. Each check mirrors the
 * explanation structure PHILOSOPHY.md asks for: THE IDEA, then per row what
 * the question supplied, what the row does, and why it helps, then READ THE
 * RESULT naming exactly what to look at. These are review signals, not proof
 * that every token is justified, the calculator works, or the answer follows.
 * Human review and real-engine checks still assess those separate questions.
 */
import type { Solution } from "./solver-schema";

/** Terms a first-time student may not know; each needs a plain-words gloss nearby. */
export const JARGON = [
  "proportional",
  "coefficient",
  "coefficients",
  "discriminant",
  "regression",
  "residual",
  "rmse",
  "parameter",
  "identity",
  "coincident",
  "asymptote",
  "extraneous",
  "collinear",
  "polynomial",
  "factor theorem",
  "vertex form",
  "standard form",
  "domain",
] as const;

/** A sentence that explains the term it uses. */
const GLOSS = /\b(?:means?|meaning|which is|that is|in other words|is (?:just|simply)|tells (?:you|us)|stands for|so that|because)\b|:\s|\u2014/i;

export type RubricCheck = { id: string; passed: boolean; detail: string };
export type RubricScore = { score: number; checks: RubricCheck[]; unexplainedJargon: string[] };

function sentences(text: string): string[] {
  return [...sentenceSegmenter.segment(text)].map(({ segment }) => segment.trim()).filter(Boolean);
}

const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Jargon used in a sentence that does not also explain it, and is not explained anywhere earlier. */
export function unexplainedJargon(texts: readonly string[]): string[] {
  const explained = new Set<string>();
  const missing = new Set<string>();
  for (const sentence of texts.flatMap(sentences)) {
    const lower = sentence.toLowerCase();
    for (const term of JARGON) {
      if (!new RegExp(`\\b${term}\\b`).test(lower)) continue;
      if (GLOSS.test(sentence) || /\(([^()]{6,})\)/.test(sentence)) explained.add(term);
      else if (!explained.has(term)) missing.add(term);
    }
  }
  return [...missing];
}

function isTeachingParagraph(text: string): boolean {
  const count = sentences(text).length;
  return count >= 2 && count <= 4 && !/\n\s*\n/.test(text);
}

// Broad offline cues deliberately stay out of production validation. They
// identify prose worth reviewing; a keyword never certifies its meaning.
const SOURCE = /\b(?:question|given|supplied|stated|original|printed|choices?|earlier|previous|above|from (?:line|row)|(?:line|row) \d+|choose|chosen|call|name|let)\b/i;
const OPERATION = /\b(?:graphs?|draws?|plots?|calculates?|evaluates?|adjusts?|fits?|tests?|stores?|defines?|shows?|displays?|returns?|uses?|substitutes?|replaces?|computes?|tries|finds?|solves?|adds?|subtracts?|multiplies?|divides?|compares?|rounds?|creates?|makes?)\b/i;
const PURPOSE = /\b(?:so|because|needed|lets?|helps?|gives?|keeps?|to (?:find|see|read|use|test|compare|match|solve|calculate|show|keep|try|watch|get))\b/i;
const NEXT_ACTION = /\b(?:next|then|after|now|click|tap|drag|move|read|look|watch|copy|check|inspect)\b|\b(?:later|following)\s+(?:row|line)\b|\b(?:row|line)\s+\d+\s+(?:uses?|reads?|takes?)\b/i;
const RESULT_LOCATION = /\b(?:line|row)\s*\d+\b|\b(?:intersection|vertex|slider|intercept|point|fitted value|list entry)\b/i;
const ANSWER_BRIDGE = /\b(?:answer|means?|gives?|represents?|requested|choice|therefore|thus|so)\b/i;

/**
 * Scores one explained solution in [0, 1] as the share of applicable checks
 * it passes. A needs_clarification solution scores 1 with no checks.
 */
export function scoreExplanation(solution: Solution, question = solution.question): RubricScore {
  if (solution.status !== "solved") return { score: 1, checks: [], unexplainedJargon: [] };
  const checks: RubricCheck[] = [];
  const rows = solution.expressions;
  const nonTrivial = rows.length >= 2 || solution.steps.length >= 2;
  const why = solution.why.trim();
  const ideaSentences = sentences(why).length;
  checks.push({
    id: "idea",
    passed: nonTrivial ? ideaSentences >= 2 && words(why) >= 20 : words(why) >= 8,
    detail: `${ideaSentences} sentence(s), ${words(why)} words in THE IDEA`,
  });
  if (rows.length > 0) {
    const thin = rows.flatMap((row, index) => (!isTeachingParagraph(row.purpose) ? [index + 1] : []));
    checks.push({ id: "row-depth", passed: thin.length === 0, detail: thin.length ? `line(s) ${thin.join(", ")} miss the 2–4 sentence paragraph target` : "every row has a 2–4 sentence paragraph" });
    const grounded = rows.filter((row) => SOURCE.test(row.purpose)).length;
    checks.push({
      id: "row-grounding",
      passed: grounded === rows.length,
      detail: `${grounded}/${rows.length} purposes include a source cue; review each nonobvious token against ${question.trim() ? "the question and earlier rows" : "its original source (question unavailable)"}`,
    });
    const operations = rows.filter((row) => OPERATION.test(row.purpose) && PURPOSE.test(row.purpose)).length;
    checks.push({ id: "row-operation-purpose", passed: operations === rows.length, detail: `${operations}/${rows.length} purposes include operation and purpose cues` });
    const nextActions = rows.filter((row) => NEXT_ACTION.test(row.purpose)).length;
    checks.push({ id: "row-next-action", passed: nextActions === rows.length, detail: `${nextActions}/${rows.length} purposes include a next-action or later-row cue` });
    const readAnswer = solution.readAnswer ?? "";
    checks.push({
      id: "read-result",
      passed: isTeachingParagraph(readAnswer) && RESULT_LOCATION.test(readAnswer) && NEXT_ACTION.test(readAnswer) && ANSWER_BRIDGE.test(readAnswer),
      detail: readAnswer ? `READ THE RESULT: ${sentences(readAnswer).length} sentence(s); review location, action, displayed value, and bridge to the answer` : "no READ THE RESULT",
    });
    const disclosure = solution.handMath ?? "";
    const categories = ["Concepts", "Manual algebra", "Manual calculations", "Desmos"];
    const missing = categories.filter((label) => !new RegExp(`${label}:\\s*\\S`, "i").test(disclosure));
    const noMathClaim = /\bno math(?:ematics)? (?:is )?required\b/i.test(disclosure);
    checks.push({
      id: "math-disclosure",
      passed: missing.length === 0 && !noMathClaim,
      detail: noMathClaim ? "equates no manual work with no mathematics" : missing.length ? `missing ${missing.join(", ")}` : "all work categories named; review student work versus calculator or internal checks",
    });
  } else {
    checks.push({
      id: "written-steps",
      passed: solution.steps.length >= 1 && solution.steps.every((step) => words(step) >= 6),
      detail: `${solution.steps.length} written step(s)`,
    });
  }
  const jargon = unexplainedJargon([why, ...rows.map((row) => row.purpose), solution.readAnswer ?? "", ...solution.steps]);
  checks.push({ id: "jargon", passed: jargon.length === 0, detail: jargon.length ? `unexplained: ${jargon.join(", ")}` : "no unexplained jargon" });
  const prose = [why, ...rows.map((row) => row.purpose), solution.readAnswer ?? ""].join(" ");
  const sliderClaim = rows.some((row) => row.slider) && !rows.some((row) => /\\sim|~/.test(row.latex)) &&
    /\bDesmos\s+(?:found|solved|computed)\s+(?:the\s+)?(?:slider|parameter|value)\b/i.test(prose);
  checks.push({ id: "honest-slider", passed: !sliderClaim, detail: sliderClaim ? "claims Desmos found the slider value" : "ok" });
  const passed = checks.filter((check) => check.passed).length;
  return { score: checks.length ? passed / checks.length : 1, checks, unexplainedJargon: jargon };
}
