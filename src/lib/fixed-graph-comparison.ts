import { affineForm, differenceForm, rational, type Rational } from "./linear-forms";
import { copiedEquation } from "./graph-point-data";
import { unwrapMathDelimiters } from "./math-delimiters";
import type { AnswerChoice } from "./solver-schema";
import type { Solution } from "./solver-schema";

export type LineRelation = "intersecting" | "parallel-distinct" | "coincident";
const zero = rational(BigInt(0));
const normalize = (text: string) => unwrapMathDelimiters(text).replace(/[−–]/g, "-");

/** Exact, parameter-free affine equations only. Unknowns, nonlinear terms,
 * restrictions, and degenerate equations are deliberately not certified. */
export function fixedLine(text: string): [Rational, Rational, Rational] | null {
  const sides = normalize(text).split("=");
  if (sides.length !== 2) return null;
  const role = (name: string) => name === "x" || name === "y" ? "variable" as const : null;
  const left = affineForm(sides[0], role), right = affineForm(sides[1], role);
  if (!left || !right) return null;
  const form = differenceForm(left, right);
  const a = form.terms.get("x") ?? zero, b = form.terms.get("y") ?? zero;
  return a.n || b.n ? [a, b, form.constant] : null;
}

const productsEqual = (a: Rational, b: Rational, c: Rational, d: Rational) =>
  a.n * b.n * c.d * d.d === c.n * d.n * a.d * b.d;

export function fixedLineRelation(first: string, second: string): LineRelation | null {
  const a = fixedLine(first), b = fixedLine(second);
  if (!a || !b) return null;
  if (!productsEqual(a[0], b[1], b[0], a[1])) return "intersecting";
  return productsEqual(a[0], b[2], b[0], a[2]) && productsEqual(a[1], b[2], b[1], a[2])
    ? "coincident" : "parallel-distinct";
}

export function requestedLineRelation(question: string): LineRelation | null {
  if (!/\bsystem\b|\bsecond equation\b/i.test(question)) return null;
  if (/\bno (?:real )?solutions?\b/i.test(question)) return "parallel-distinct";
  if (/\binfinitely many solutions\b|\binfinite (?:number of )?solutions\b/i.test(question)) return "coincident";
  if (/\bexactly one (?:real )?solution\b|\bunique solution\b/i.test(question)) return "intersecting";
  return null;
}

/** A search cue, not a certificate: choices still need transcription and proof. */
export function hasGraphChoiceCue(question: string): boolean {
  return /\bwhich\b/i.test(question) && /\bequation|\bgraph|\bfunction/i.test(question) &&
    /\bsolutions?\b|\bintersect|\bparallel|\boverlap|\bcoincid|\btangen|\broot|\bzero/i.test(question);
}

/** Validate a generated graph-choice workflow, never generate a candidate.
 * Match every printed choice, prove the requested relationship exactly, and
 * bind the selected label to the actual inspected row. This cannot certify
 * arbitrary visual claims, sampled curves, or parameter-dependent graphs. */
export function checkFixedGraphChoices(question: string, choices: AnswerChoice[] | null, candidate: { rows: readonly { latex: string }[]; result: Solution["result"] }): { error: string } | { verified: LineRelation } | null {
  const expected = requestedLineRelation(question);
  if (!expected || !choices?.length || !choices.every(c => fixedLine(c.text)) ||
      !candidate.result || !("type" in candidate.result) || !["visual_choice", "graph_overlap", "intersection"].includes(candidate.result.type)) return null;
  const rows = candidate.rows;
  const sourceIndex = rows.findIndex(r => fixedLine(r.latex) && copiedEquation(normalize(question), normalize(r.latex)));
  if (sourceIndex < 0) return { error: "A fixed-line choice comparison must include the original equation unchanged; its source graph is missing." };
  const source = rows[sourceIndex].latex;
  const matches = choices.filter(c => fixedLineRelation(source, c.text) === expected);
  if (matches.length !== 1 || matches[0].label !== candidate.result.choiceLabel) {
    return { error: "The exact original-equation comparison does not uniquely support the selected answer choice (intersections, parallel distinct lines, and overlap were checked separately)." };
  }
  const sameText = (a: string, b: string) => normalize(a).replace(/\s/g, "") === normalize(b).replace(/\s/g, "");
  const choiceRows = choices.map(c => rows.findIndex(r => sameText(r.latex, c.text) || copiedEquation(normalize(c.text), normalize(r.latex))));
  if (choiceRows.some(index => index < 0)) return { error: "Graph every answer choice unchanged for this visual comparison; do not seed only the already-selected answer." };
  const inspected = new Set([candidate.result.row, ...candidate.result.relatedRows]);
  const chosenIndex = choiceRows[choices.findIndex(c => c.label === matches[0].label)];
  if (!inspected.has(sourceIndex + 1) || !inspected.has(chosenIndex + 1)) return { error: "The visual readout must identify both the original graph and the graph of the selected answer choice." };
  return { verified: expected };
}
