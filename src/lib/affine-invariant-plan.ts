import { affineForm, affineSolutionSpace, differenceForm, formatRational, toNumber, type NameRole } from "./linear-forms";
import { normalizeDesmosExpressions } from "./desmos-latex";
import { isScalarPolynomial, polynomialReadoutValue } from "./polynomial-invariants";
import type { Explanation } from "./solve-cache";
import type { Candidate } from "./strategy-selection";

const QUESTION = /^Real\s+numbers\s+([A-Za-z])\s+and\s+([A-Za-z])\s+satisfy\s+(.+?)\.\s*(?:What\s+is\s+(?:the\s+)?value\s+of|Find(?:\s+the\s+value\s+of)?|Evaluate)\s+(.+?)\s*[?.]?$/i;
const SYMBOL = /\\[A-Za-z]+|[A-Za-z](?:_\{[A-Za-z0-9]+\}|_[A-Za-z0-9])?/g;

function normalize(question: string): string {
  const superscripts: Record<string, string> = { "²": "^2", "³": "^3", "⁴": "^4", "⁵": "^5", "⁶": "^6" };
  return question.replace(/[²³⁴⁵⁶]/g, (power) => superscripts[power])
    .replace(/[−–]/g, "-").replace(/\$/g, "").replace(/\s+/g, " ").trim();
}

/** A deliberately complete two-variable grammar. An additional domain,
 * inequality, equation, or unknown symbol is not silently ignored. Exact
 * substitution proves the target is constant over the entire affine line;
 * a fitted pair or a few numerical examples never establish that fact. */
export function affineInvariantPlan(question: string): {
  candidate: Candidate; explanation: Explanation; structure: string;
  supportsChoices: true; discardCalculatorAlternatives: true;
} | null {
  if (question.length > 4096) return null;
  const match = normalize(question).match(QUESTION);
  if (!match || match[1] === match[2]) return null;
  const names = [match[1], match[2]];
  const role: NameRole = (name) => names.includes(name) ? "variable" : null;
  const sides = match[3].split("=");
  if (sides.length !== 2 || !sides.every((side) => isScalarPolynomial(side, role))) return null;
  const [left, right] = sides.map((side) => affineForm(side, role));
  if (!left || !right) return null;
  const condition = differenceForm(left, right);
  // Both declared unknowns must have nonzero coefficients: this is a line
  // of possible pairs, not a contradiction, tautology, or one solved variable.
  if (condition.terms.size !== 2 || !names.every((name) => condition.terms.has(name))) return null;
  const coefficients = [...condition.terms.values()].map((coefficient) => Math.abs(toNumber(coefficient)));
  if (coefficients.some((coefficient) => coefficient < 1e-6 || coefficient > 1e6) || Math.abs(toNumber(condition.constant)) > 1e9) return null;
  const target = match[4];
  const value = polynomialReadoutValue(target, role, affineSolutionSpace([condition], names));
  if (value === null) return null;
  const numeric = toNumber(value);
  // Do not turn a mathematically exact proof into an unreliable display at
  // extreme magnitudes. Ordinary model solving remains available outside it.
  if (!Number.isFinite(numeric) || Math.abs(numeric) > 1e12 || (numeric !== 0 && Math.abs(numeric) < 1e-12)) return null;
  const rename = new Map([[names[0], "p"], [names[1], "q"]]);
  const row = (text: string) => text.replace(/[·×]|\\(?:cdot|times)(?![A-Za-z])/g, "*")
    .replace(/\\(?:left|right)(?![A-Za-z])/g, "").replace(SYMBOL, (token) => rename.get(token) ?? token).replace(/\s+/g, "");
  const rows = normalizeDesmosExpressions([`${row(sides[0])}\\sim${row(sides[1])}`, row(target)].map((latex) => ({ latex, purpose: "" }))).map(({ latex }) => latex);
  const answer = formatRational(value);
  const renameNote = names[0] === "p" && names[1] === "q"
    ? "Keep the question's p and q."
    : `Use p for ${names[0]} and q for ${names[1]}, so Desmos treats both as fitted numbers rather than graph coordinates.`;
  return {
    candidate: {
      techniqueId: "parameter-regression", strategy: null, rung: 4,
      rows: rows.map((latex) => ({ latex, slider: null, copiesRow: null })),
      answer,
      result: { type: "numeric", row: 2, relatedRows: [1], value: numeric, listIndex: null,
        answerFrom: "value", choiceLabel: null, detail: "The original target, fixed for every pair satisfying the equation" },
      answerState: null, parameters: [], conditionType: null, distinguishes: null, graphBounds: null,
      cost: { derivationSteps: 0, oneOffFacts: 0, newPrimitives: 0, setupConstructions: 0, manualIterations: 0 },
    },
    supportsChoices: true,
    // This proof-backed two-row plan is complete. A shorter calculator-only
    // alternative that merely picks a pair or states the answer is not one.
    // Genuine paper alternatives are retained by the caller.
    discardCalculatorAlternatives: true,
    structure: "One equation leaves many possible pairs, but the requested expression has the same value for every pair.",
    explanation: {
      why: "The equation does not determine each number separately. It does determine the value of the expression: substituting the equation into the whole expression cancels every dependence on the remaining free number. Desmos can therefore fit any pair satisfying the equation and evaluate the original expression directly. The individual fitted numbers may change; the final value does not.",
      handMath: null,
      readAnswer: `Read row 2: ${answer}. You do not need particular values of ${names[0]} and ${names[1]}; every pair that satisfies the original equation gives this result.`,
      steps: [],
      purposes: [
        `${renameNote} Replace the original equation's equals sign with ~ and leave p and q undefined. Desmos fits a pair satisfying that same equation; it does not claim the pair is unique.`,
        "Enter the expression exactly as asked, using the same renamed letters. It has the same value for every allowed pair, so the result is independent of which pair the regression finds.",
      ],
    },
  };
}
