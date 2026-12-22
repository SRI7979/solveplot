/**
 * Points on a line given relative to one unknown offset: (k, 13) and
 * (k + 7, −15), asking for the height b of a third point (k − 5, b). The line's
 * steepness and the third height depend only on the distances between the
 * positions, never on k, so the Desmos way re-anchors the first position at 0
 * and keeps those distances (library strategy 80, gold 017):
 *
 *   x_{1}=[0,7]
 *   y_{1}=[13,-15]
 *   y_{1}\sim mx_{1}+h
 *   x=-5
 *
 * The student never solves for k, never computes a slope, and never writes the
 * line formula over symbolic coordinates. Exactness is checked here, and only
 * a complete structure is recognized: the offset may appear nowhere else, the
 * shape must be a line, and the requested quantity must be the height of the
 * third point. Anything else keeps ordinary model solving.
 */
import { unwrapMathDelimiters } from "./math-delimiters";
import type { Explanation } from "./solve-cache";
import type { Candidate } from "./strategy-selection";

type Frac = { n: bigint; d: bigint };
// BigInt() rather than ZERO literals: the project targets below ES2020.
const ZERO = BigInt(0), ONE = BigInt(1), TWO = BigInt(2), FIVE = BigInt(5), TEN = BigInt(10);
const power = (base: bigint, exponent: number) => { let result = ONE; for (let i = 0; i < exponent; i += 1) result *= base; return result; };
const gcd = (a: bigint, b: bigint): bigint => (b === ZERO ? a : gcd(b, a % b));
function frac(n: bigint, d = ONE): Frac {
  if (d < ZERO) { n = -n; d = -d; }
  const g = gcd(n < ZERO ? -n : n, d) || ONE;
  return { n: n / g, d: d / g };
}
const sub = (a: Frac, b: Frac) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
const div = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);
const isZero = (a: Frac) => a.n === ZERO;
const same = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
const toNumber = (a: Frac) => Number(a.n) / Number(a.d);

function parseDecimal(text: string): Frac | null {
  const match = text.replace(/\s+/g, "").match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) return null;
  const fraction = match[3] ?? "";
  const n = BigInt(match[2] + fraction) * (match[1] ? -ONE : ONE);
  return frac(n, power(TEN, fraction.length));
}

/** An integer, a terminating decimal, or a fraction p/q. */
function show(value: Frac): string {
  if (value.d === ONE) return value.n.toString();
  let rest = value.d;
  let twos = 0, fives = 0;
  while (rest % TWO === ZERO) { rest /= TWO; twos += 1; }
  while (rest % FIVE === ZERO) { rest /= FIVE; fives += 1; }
  if (rest !== ONE) return `${value.n}/${value.d}`;
  const places = Math.max(twos, fives);
  const scaled = value.n * power(TEN, places) / value.d;
  const sign = scaled < ZERO ? "-" : "";
  const digits = (scaled < ZERO ? -scaled : scaled).toString().padStart(places + 1, "0");
  return `${sign}${digits.slice(0, digits.length - places)}.${digits.slice(digits.length - places)}`.replace(/\.?0+$/, "");
}

const AXES = new Set(["x", "y"]);
const NUMBER = String.raw`\d+(?:\.\d+)?`;
const POINT = new RegExp(String.raw`\(\s*([a-z])\s*(?:([+-])\s*(${NUMBER}))?\s*,\s*(-?\s*${NUMBER}|[a-z])\s*\)`, "g");

// A printed table row "k + 7 | -15" is the position (k + 7, -15).
const TABLE_ROW = new RegExp(String.raw`^[ \t]*([a-z](?:\s*[+-]\s*${NUMBER})?)[ \t]*\|[ \t]*(-?\s*${NUMBER}|[a-z])[ \t]*$`, "gm");
const plain = (question: string) => unwrapMathDelimiters(question).replace(/[−–]/g, "-").replace(/\\(?:left|right)/g, "").replace(/\$/g, "").replace(TABLE_ROW, "($1, $2)");

type Position = { text: string; letter: string; offset: Frac; y: string };
function positions(text: string): Position[] {
  const found: Position[] = [];
  for (const match of text.matchAll(POINT)) {
    if (AXES.has(match[1])) continue;
    const offset = match[3] ? parseDecimal(match[3])! : frac(ZERO);
    found.push({ text: match[0], letter: match[1], offset: match[2] === "-" ? sub(frac(ZERO), offset) : offset, y: match[4].replace(/\s+/g, "") });
  }
  return found;
}

/** The letter used as an offset in two or more printed positions, or null. */
function offsetLetter(points: readonly Position[]): string | null {
  const counts = new Map<string, number>();
  for (const point of points) counts.set(point.letter, (counts.get(point.letter) ?? 0) + 1);
  const common = [...counts].filter(([, count]) => count >= 2);
  return common.length === 1 ? common[0][0] : null;
}

/**
 * Loose retrieval cue: two or more printed positions share one unknown letter
 * (k, k + 7), so the question may depend only on distances between them. This
 * is a search hypothesis, never an answer: the exact plan below is stricter.
 */
export function hasOffsetPointsCue(question: string): boolean {
  const points = positions(plain(question));
  const letter = offsetLetter(points);
  return letter !== null && points.filter((point) => point.letter === letter).some((point) => !isZero(point.offset));
}

export type RelativeLine = {
  offset: string;
  target: string;
  /** Positions measured from the first known point, as printed calculator numbers. */
  anchored: { xs: string[]; ys: string[]; targetX: string };
  answer: string;
  value: number;
};

const NON_LINE = /\b(?:parabola|parabolic|quadratic|exponential|cubic|polynomial|circle|curve|sinusoid|best fit|approximate(?:ly)?)\b/i;

/**
 * Exact facts for the complete supported structure; null for anything else.
 * Two known points and one unknown point on a line, all offset from the same
 * letter, which appears nowhere else; the question asks for the unknown height.
 */
export function relativeLineFacts(question: string): RelativeLine | null {
  const text = plain(question);
  if (!/\b(?:line|linear)\b/i.test(text) || NON_LINE.test(text)) return null;
  const points = positions(text);
  const letter = offsetLetter(points);
  if (!letter || points.some((point) => point.letter !== letter) || points.length !== 3) return null;
  const known = points.filter((point) => parseDecimal(point.y) !== null);
  const unknown = points.filter((point) => parseDecimal(point.y) === null);
  if (known.length !== 2 || unknown.length !== 1) return null;
  const target = unknown[0];
  if (target.y === letter || AXES.has(target.y)) return null;
  const [first, second] = known;
  if (same(first.offset, second.offset) || known.some((point) => same(point.offset, target.offset))) return null;

  // The offset may appear only inside the three positions and its own "constants" clause.
  let rest = points.reduce((remaining, point) => remaining.replace(point.text, " "), text);
  rest = rest.replace(new RegExp(String.raw`\bwhere\s+(?:${letter}\s+and\s+${target.y}|${target.y}\s+and\s+${letter})\s+are\s+(?:real\s+)?constants?`, "i"), " ");
  if (new RegExp(String.raw`(?<![A-Za-z])${letter}(?![A-Za-z])`).test(rest)) return null;
  if (!new RegExp(String.raw`\b(?:value\s+of|what\s+is|find|determine)\s+${target.y}\b`, "i").test(rest)) return null;
  // The unknown height may be mentioned only as the thing requested.
  if (new RegExp(String.raw`\b(?:value\s+of|what\s+is|find|determine)\s+(?!${target.y}\b)[a-z]\b`, "i").test(rest)) return null;

  const y1 = parseDecimal(first.y)!, y2 = parseDecimal(second.y)!;
  const dx = sub(second.offset, first.offset);
  const targetX = sub(target.offset, first.offset);
  const slope = div(sub(y2, y1), dx);
  const value = add(y1, mul(slope, targetX));
  return {
    offset: letter,
    target: target.y,
    anchored: { xs: ["0", show(dx)], ys: [show(y1), show(y2)], targetX: show(targetX) },
    answer: show(value),
    value: toNumber(value),
  };
}

const compactRow = (latex: string) => latex.replace(/\s+|\\(?:left|right)/g, "");

function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i += 1) {
    if ("([{".includes(text[i])) depth += 1;
    else if (")]}".includes(text[i])) depth -= 1;
    else if (text[i] === "," && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  return parts;
}

/**
 * A bracket regression over a line through symbolic positions writes the line
 * formula y = mx + b with the offset inside it (mk+b, m(k+7)+b), and an
 * intercept clause becomes "this position equals 0". Both are student
 * reasoning that sits inside a short row. Counting them is a floor the model's
 * own report cannot lower; copied numbers and a table anchored at 0 never match.
 */
export function relativeLineConstruction(
  question: string,
  rows: ReadonlyArray<{ latex: string }>,
): { derivationFloor: number; factFloor: number } | null {
  const text = plain(question);
  const letter = offsetLetter(positions(text));
  if (!letter || !hasOffsetPointsCue(question)) return null;
  const lineAtOffset = new RegExp(String.raw`^[a-z](?:\*|\\cdot)?\(?${letter}(?:[+-]${NUMBER})?\)?\+[a-z]$`);
  const bareOffset = new RegExp(String.raw`^${letter}(?:[+-]${NUMBER})?$`);
  const asksIntercept = /\b[xy]-intercept\b/i.test(text);
  let derivationFloor = 0, factFloor = 0;
  for (const row of rows) {
    const match = compactRow(row.latex).match(/^\[(.+)\](?:\\sim|~)\[(.+)\]$/);
    if (!match) continue;
    const left = splitTopLevel(match[1]), right = splitTopLevel(match[2]);
    if (left.filter((entry) => lineAtOffset.test(entry)).length >= 2) derivationFloor = 1;
    if (asksIntercept && left.some((entry, index) => bareOffset.test(entry) && right[index] === "0")) factFloor = 1;
  }
  return derivationFloor || factFloor ? { derivationFloor, factFloor } : null;
}

function letterFor(options: readonly string[], used: ReadonlySet<string>): string | null {
  return options.find((letter) => !used.has(letter)) ?? null;
}

const units = (value: Frac) => {
  const amount = show(value.n < ZERO ? frac(-value.n, value.d) : value);
  return `${amount} ${amount === "1" ? "unit" : "units"}`;
};
const side = (value: Frac) => (value.n < ZERO ? "left" : "right");

export type RelativePositionPlan = { candidate: Candidate; explanation: Explanation; structure: string; supportsChoices: true };

export function relativePositionPlan(question: string): RelativePositionPlan | null {
  const facts = relativeLineFacts(question);
  if (!facts) return null;
  const used = new Set(plain(question).match(/\b[a-z]\b/g) ?? []);
  const slope = letterFor(["m", "s", "p", "q"], used);
  const height = letterFor(["h", "c", "d", "g"], used);
  if (!slope || !height) return null;

  const { xs, ys, targetX } = facts.anchored;
  const secondX = parseDecimal(xs[1])!, targetPosition = parseDecimal(targetX)!;
  const rows = [
    `x_{1}=[${xs.join(",")}]`,
    `y_{1}=[${ys.join(",")}]`,
    `y_{1}\\sim ${slope}x_{1}+${height}`,
    `x=${targetX}`,
  ];
  const farthest = [0, toNumber(secondX), toNumber(targetPosition)];
  const heights = [...ys.map(Number), facts.value];
  const pad = Math.max(2, (Math.max(...farthest) - Math.min(...farthest)) / 4);
  const heightPad = Math.max(2, (Math.max(...heights) - Math.min(...heights)) / 4);
  const candidate: Candidate = {
    techniqueId: "linear-regression",
    strategy: 80,
    rung: 4,
    rows: rows.map((latex) => ({ latex, slider: null, copiesRow: null })),
    answer: facts.answer,
    result: {
      type: "intersection",
      row: 4,
      relatedRows: [3],
      value: null,
      listIndex: null,
      answerFrom: "reasoning",
      choiceLabel: null,
      detail: `the height ${facts.target} where the fitted line meets the vertical line x=${targetX}`,
    },
    answerState: null,
    parameters: [],
    conditionType: null,
    distinguishes: null,
    graphBounds: {
      left: Math.min(...farthest) - pad, right: Math.max(...farthest) + pad,
      bottom: Math.min(...heights) - heightPad, top: Math.max(...heights) + heightPad,
    },
    cost: { derivationSteps: 0, newPrimitives: 0, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 },
  };
  const offset = facts.offset;
  const explanation: Explanation = {
    why:
      `We don't need to know ${offset}. The second point is ${units(secondX)} to the ${side(secondX)} of the first one, and the point we are looking for is ${units(targetPosition)} to the ${side(targetPosition)} of the first one. ` +
      `We can keep those distances the same and let Desmos find the height.`,
    handMath:
      `Concepts: only the distances between the points matter, so the first point can sit at x=0 and the others keep their distances from it. A fitted line gives the height at any x, and an intersection is read by clicking it. ` +
      `Manual algebra: None. Manual calculations: None. ` +
      `Desmos: finds the line through the two points, including its slope, and shows where that line meets x=${targetX}.`,
    readAnswer: `The two lines meet at (${targetX}, ${facts.answer}). The second number is the height, so ${facts.target} = ${facts.answer}.`,
    steps: [],
    purposes: [
      `Place the first point at x = 0 and the second point ${units(secondX)} to the ${side(secondX)}, at x = ${xs[1]}. Moving both points sideways together does not change the line's steepness or the height we want, so ${offset} is not needed.`,
      `Enter the matching heights in the same order: ${ys[0]} for the first point and ${ys[1]} for the second. Together the two lists describe the two points.`,
      `Type y_1~${slope}x_1+${height}. The ~ asks Desmos to find the line that fits our two points, so Desmos finds the slope ${slope} for us. We use ${height} instead of ${facts.target} so it is not confused with the ${facts.target} in the question.`,
      `Type x=${targetX}. The point we are looking for is ${units(targetPosition)} to the ${side(targetPosition)} of the first point, which sits at x = 0. Click where this vertical line meets the fitted line.`,
    ],
  };
  return {
    candidate,
    explanation,
    structure: `Three positions on a line are given relative to the same unknown ${offset}; only the distances between them matter.`,
    supportsChoices: true,
  };
}
