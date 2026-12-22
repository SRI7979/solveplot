import { affineForm, formatRational, parseDecimal, rational, toNumber, type Rational } from "./linear-forms";
import { polynomialTerms } from "./polynomial-invariants";
import { unwrapMathDelimiters } from "./math-delimiters";
import { normalizeDesmosExpressions } from "./desmos-latex";
import type { AnswerChoice } from "./solver-schema";
import type { Candidate } from "./strategy-selection";
import type { Explanation } from "./solve-cache";

const ZERO = rational(BigInt(0));
const ROMAN = ["I", "II", "III"];
const compare = (a: Rational, b: Rational) => a.n * b.d - b.n * a.d;

/** Only exact Roman-numeral sets, never numeric choice positions. */
function choiceSet(text: string): string | null {
  const plain = text.trim().replace(/\.$/, "");
  if (!/^(?:I|II|III)(?:(?:,\s*(?:and\s+)?|\s+and\s+)(?:I|II|III))*(?:\s+only)?$/.test(plain)) return null;
  const values = plain.match(/\b(?:III|II|I)\b/g)!;
  if (new Set(values).size !== values.length) return null;
  return ROMAN.filter(value => values.includes(value)).join(",");
}

function normalize(text: string): string {
  return unwrapMathDelimiters(text).replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/\\(?:left|right)(?![a-z])/g, "").replace(/\\(?:cdot|times)(?![a-z])/g, "*")
    .replace(/\\(?:geq|ge)(?![a-z])|≥/g, ">=").replace(/\\(?:leq|le)(?![a-z])|≤/g, "<=")
    .replace(/\s+/g, " ").trim();
}

export type ProposedSolutionsProof = {
  parameter: string; bound: string; operator: string; sample: number;
  left: string; right: string; proposed: string[];
  residuals: string[]; sampleValues: number[]; works: boolean[];
  choice: AnswerChoice;
};

/** Compare model-emitted polynomials exactly, without replacing their rows. */
function samePolynomial(left: string, right: string, names: readonly string[]): boolean {
  const role = (name: string) => names.includes(name) ? "variable" as const : null;
  const a = polynomialTerms(left, role), b = polynomialTerms(right, role);
  return Boolean(a && b && a.size === b.size && [...a].every(([key, value]) => {
    const other = b.get(key);
    return other && compare(value, other) === BigInt(0);
  }));
}

/** Verify an existing three-row simultaneous test against the complete proof.
 * A matching answer alone never authorizes relabeling an unrelated list. */
export function matchesProposedResidualList(proof: ProposedSolutionsProof, rows: readonly { latex: string }[]): boolean {
  if (rows.length !== 3) return false;
  const expressions = rows.map(row => normalize(row.latex).replace(/\s+/g, ""));
  if (expressions[0] !== `${proof.parameter}=${proof.sample}`) return false;
  const list = /^([A-Z])=\[([^\[\]]+)\]$/.exec(expressions[1]);
  if (!list) return false;
  const entries = list[2].split(",");
  if (entries.length !== proof.proposed.length || !entries.every((entry, i) => samePolynomial(entry, proof.proposed[i], [proof.parameter]))) return false;
  const residual = `(${proof.left.replace(/x/g, list[1])})-(${proof.right.replace(/x/g, list[1])})`;
  return samePolynomial(expressions[2], residual, [proof.parameter, list[1]]);
}

/** Count distinct matching coordinates in an original-equation graph test.
 * This is a workflow proxy, not measured clicks or a global graph penalty. */
export function proposedGraphReadCount(proof: ProposedSolutionsProof, rows: readonly { latex: string }[]): number {
  if (rows.length !== 3) return 0;
  const expressions = rows.map(row => normalize(row.latex).replace(/\s+/g, ""));
  if (expressions[0] !== `${proof.parameter}=${proof.sample}`) return 0;
  const graphs = expressions.slice(1).map(row => /^y=(.+)$/.exec(row)?.[1]);
  if (!graphs.every(Boolean)) return 0;
  const names = [proof.parameter, "x"];
  const matches = (left: string, right: string) => samePolynomial(graphs[0]!, left, names) && samePolynomial(graphs[1]!, right, names);
  if (!matches(proof.left, proof.right) && !matches(proof.right, proof.left)) return 0;
  const coordinates = proof.proposed.filter((_, i) => proof.works[i]).map(value => {
    const terms = polynomialTerms(value, name => name === proof.parameter ? rational(BigInt(proof.sample)) : null);
    return formatRational(terms?.get("") ?? ZERO);
  });
  return new Set(coordinates).size;
}

/** A bounded polynomial equation, three printed affine candidates and one
 * half-line parameter restriction. Every candidate's residual must be either
 * identically zero or provably nonzero throughout that half-line. A residual
 * that can cross zero, nonlinear residual, extra condition or unfamiliar
 * wording declines. The sample is chosen only AFTER the exact proof. */
export function proveProposedSolutions(question: string, choices?: readonly AnswerChoice[] | null): ProposedSolutionsProof | null {
  if (!choices || choices.length < 2 || choices.length > 8 || question.length > 4000) return null;
  if (new Set(choices.map(choice => choice.label)).size !== choices.length || choices.some(choice => !choiceSet(choice.text))) return null;
  let text = normalize(question);
  // Transcriptions sometimes repeat the choices. Only the complete supplied
  // suffix may be removed, never an arbitrary trailing restriction.
  const listed = choices.map(choice => `${choice.label}) ${normalize(choice.text)}`);
  for (const separator of [", ", " "]) for (const prefix of [" Answer choices: ", " "]) {
    const suffix = prefix + listed.join(separator);
    if (text.endsWith(suffix)) text = text.slice(0, -suffix.length);
  }
  const match = text.match(/^(?:(?:In the equation|The equation)\s+)?(.+?)=(.+?)[,.]?\s*(?:where\s+|with\s+)([a-wz])\s*(>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)[,.]?\s*Which (?:of the following )?(?:are|values of x are) solutions(?: (?:to|of) (?:the |this )?equation)?\?\s*I[.)]\s*(.+?)\s+II[.)]\s*(.+?)\s+III[.)]\s*(.+?)$/);
  if (!match) return null;
  const [, rawLeft, rawRight, parameter, operator, boundText, ...rawProposed] = match;
  if (parameter === "e") return null; // Desmos reserves Euler's constant.
  const clean = (value: string) => value.replace(/\s+/g, "");
  const [left, right, ...proposed] = [rawLeft, rawRight, ...rawProposed].map(clean);
  const bound = parseDecimal(boundText);
  if (Math.abs(toNumber(bound)) > 1000) return null;
  // Restrict identifiers before textual substitution: no subscripts, function
  // names, hidden conditions, or replacement inside a LaTeX command.
  const allowed = new RegExp(`^[0-9${parameter}x+*/^(){}.-]+$`);
  if (![left, right, ...proposed].every(value => allowed.test(value)) || !`${left}${right}`.includes("x")) return null;
  const role = (name: string) => name === parameter ? "variable" as const : null;
  if (!proposed.every(value => affineForm(value, role))) return null;
  if (![left, right].every(value => polynomialTerms(value, name => name === "x" || name === parameter ? "variable" : null))) return null;
  const lower = operator.startsWith(">");
  const inclusive = operator.endsWith("=");
  const sample = lower ? Math.floor(toNumber(bound)) + 1 : Math.ceil(toNumber(bound)) - 1;
  const works: boolean[] = [], residuals: string[] = [], sampleValues: number[] = [];
  for (const value of proposed) {
    const residual = `(${left.replace(/x/g, `(${value})`)})-(${right.replace(/x/g, `(${value})`)})`;
    const terms = polynomialTerms(residual, role);
    if (!terms || [...terms.keys()].some(key => key !== "" && key !== parameter)) return null;
    const slope = terms.get(parameter) ?? ZERO, constant = terms.get("") ?? ZERO;
    const isZero = !slope.n && !constant.n;
    if (slope.n) {
      const root = rational(-constant.n * slope.d, constant.d * slope.n);
      const relation = compare(root, bound);
      if (lower ? (inclusive ? relation >= BigInt(0) : relation > BigInt(0)) : (inclusive ? relation <= BigInt(0) : relation < BigInt(0))) return null;
    }
    works.push(isZero);
    residuals.push(!slope.n ? formatRational(constant) : `${formatRational(slope)}${parameter}${constant.n < BigInt(0) ? "" : "+"}${formatRational(constant)}`);
    const evaluated = polynomialTerms(residual, name => name === parameter ? rational(BigInt(sample)) : null);
    if (!evaluated || [...evaluated.keys()].some(key => key !== "")) return null;
    const numeric = toNumber(evaluated.get("") ?? ZERO);
    // Do not rely on a calculator's tiny rounded residual to distinguish a
    // failed candidate from zero. Unsupported conditioning uses normal solving.
    if (!Number.isFinite(numeric) || Math.abs(numeric) > 1e9 || (!isZero && Math.abs(numeric) < 1e-4)) return null;
    sampleValues.push(numeric);
  }
  const set = ROMAN.filter((_, index) => works[index]).join(",");
  const matching = choices.filter(choice => choiceSet(choice.text) === set);
  if (matching.length !== 1) return null;
  return { parameter, bound: boundText, operator, sample, left, right, proposed, residuals, sampleValues, works, choice: matching[0] };
}

export function proposedSolutionsPlan(question: string, choices?: readonly AnswerChoice[] | null): {
  candidate: Candidate; explanation: Explanation; structure: string;
  supportsChoices: true; choiceMapped: true; repairRetriedEntries: true; refreshSaved: true;
} | null {
  const proof = proveProposedSolutions(question, choices);
  if (!proof) return null;
  const { parameter, sample, left, right, proposed, works, choice } = proof;
  const passed = ROMAN.filter((_, index) => works[index]).join(" and ");
  const rows = normalizeDesmosExpressions([`${parameter}=${sample}`, `L=[${proposed.join(",")}]`, `(${left.replace(/x/g, "L")})-(${right.replace(/x/g, "L")})`].map(latex => ({ latex, purpose: "" }))).map(row => row.latex);
  return {
    supportsChoices: true, choiceMapped: true, repairRetriedEntries: true, refreshSaved: true,
    structure: "Test the printed candidates together in the original equation; an exact parameter-domain check justifies the zero pattern for every allowed value.",
    candidate: {
      techniqueId: "answer-choice-list", strategy: 21, rung: 4,
      rows: rows.map(latex => ({ latex, slider: null, copiesRow: null })),
      answer: `${choice.label}) ${choice.text}`,
      // Entries correspond to I/II/III, NOT A/B/C/D. A single zero must never
      // be interpreted as a numeric answer or an answer-choice position.
      result: { type: "visual_choice", row: 3, relatedRows: [1, 2], value: null, listIndex: null,
        answerFrom: "reasoning", choiceLabel: choice.label, detail: `Zero entries match ${passed}; select the answer choice containing exactly those statements` },
      answerState: null, parameters: [], conditionType: null, distinguishes: null, graphBounds: null,
      cost: { derivationSteps: 0, oneOffFacts: 0, newPrimitives: 0, setupConstructions: 0, manualIterations: 0 },
    },
    explanation: {
      why: `A proposed value works when the two sides of the original equation are equal, so their difference is 0. The list tests all three proposed values at once. An exact check confirms that the same entries are zero for every allowed ${parameter}; trying ${sample} alone would not prove that.`,
      handMath: null, steps: [],
      readAnswer: `Row 3 shows [${proof.sampleValues.join(", ")}]. The zero entries correspond to ${passed}, so choose ${choice.label}) ${choice.text}.`,
      purposes: [
        `Set ${parameter} to ${sample}, a value the question allows. The zero pattern has been checked for every allowed ${parameter}, so this value makes the calculator test easy to read.`,
        "Put I, II, and III in one list, in that order. Desmos will try all three together, so you do not need to substitute each value by hand.",
        "Replace x with L on both sides of the original equation and subtract the right side from the left. Each 0 means the matching proposed value makes both sides equal; a nonzero number means it does not work.",
      ],
    },
  };
}
