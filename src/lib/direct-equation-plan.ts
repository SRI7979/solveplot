import { affineForm, determinedValue, differenceForm, formatRational, toNumber } from "./linear-forms";
import type { Explanation } from "./solve-cache";
import type { Candidate } from "./strategy-selection";

/** A deliberately bounded recognizer: one printed affine equation, asking
 * for its one unknown. Prove uniqueness internally; never simplify the rows
 * the student copies. Nonlinear, constrained and multi-equation tasks stay
 * with normal discovery rather than trusting one numerical regression root. */
export function directEquationPlan(question: string) {
  const text = question.replace(/[−–]/g, "-").replace(/\$/g, "").replace(/\s+/g, " ").trim();
  if ((text.match(/=/g) ?? []).length !== 1) return null;
  const after = text.match(/^(?:In the (?:given )?equation[, :]*\s*)?(.+?)\s*[.,]?\s*(?:What (?:is the )?value of ([a-z]) (?:is (?:the |a )?solution to (?:the |this )?(?:given )?equation|satisfies (?:the |this )?(?:given )?equation)|What is the value of ([a-z])|Solve for ([a-z]))\s*\?\s*$/i);
  const before = text.match(/^(?:What value of ([a-z]) satisfies|Solve for ([a-z]) (?:in|using))\s+(.+?)\s*\?\s*$/i);
  if (!after && !before) return null;
  const variable = after ? after[2] ?? after[3] ?? after[4] : before![1] ?? before![2];
  // e and i are reserved constants, not unknown scalar parameters.
  if (!variable || /[ei]/.test(variable)) return null;
  const equation = (after ? after[1] : before![3]).trim().replace(/[.,]\s*$/, "");
  const [left, right] = equation.split("=").map(side => side.trim());
  const role = (name: string) => name === variable ? "variable" as const : null;
  const lhs = affineForm(left, role), rhs = affineForm(right, role);
  const target = affineForm(variable, role);
  if (!lhs || !rhs || !target) return null;
  const value = determinedValue([differenceForm(lhs, rhs)], target);
  if (!value || !Number.isFinite(toNumber(value)) || Math.abs(toNumber(value)) > 1e8) return null;
  const answer = formatRational(value);
  const display = String(Number(toNumber(value).toPrecision(6)));
  const regressionReadout = answer.includes("/")
    ? `Desmos displays a decimal approximation, about ${display}. SolvePlot supplies the exact value ${answer}; match the readout to that value rather than treating the rounded decimal as exact.`
    : `Its fitted value is ${answer}.`;
  const graphReadout = answer.includes("/")
    ? `The intersection's x-coordinate is approximately ${display}; SolvePlot supplies its exact value, ${answer}.`
    : `The intersection's x-coordinate is ${answer}.`;
  // Bare x/y are graph coordinates. A subscript preserves the printed name
  // while making it a scalar parameter; t and other scalar names stay intact.
  const fitted = /[xy]/.test(variable) ? `${variable}_{1}` : variable;
  const rename = (side: string, name: string) => side.replace(/\\[A-Za-z]+|[a-z]/g, token => token === variable ? name : token);
  const row = `${rename(left, fitted)}\\sim ${rename(right, fitted)}`;
  const result = { type: "numeric" as const, row: 1, relatedRows: [] as number[], value: toNumber(value), listIndex: null, answerFrom: "value" as const, choiceLabel: null, detail: `Read the fitted ${fitted} under Regression Parameters.` };
  const candidate: Candidate = {
    techniqueId: "parameter-regression", strategy: 17, rung: 4,
    rows: [{ latex: row, slider: null, copiesRow: null }], answer, result,
    answerState: null, parameters: [], conditionType: null, distinguishes: null, graphBounds: null,
    cost: { derivationSteps: 0, newPrimitives: 0, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 },
  };
  const mapping = fitted === variable ? `Keep ${variable} exactly as printed.` : `Use ${variable}_1 for ${variable}, because bare ${variable} is a graph coordinate in Desmos; this is only a rename.`;
  const explanation: Explanation = {
    why: "The equation has one unknown and one unique solution. Regression lets Desmos find that value directly, without expanding, rearranging, or graphing separate sides.",
    handMath: "Concepts: ~ asks Desmos to fit the unknown so the two sides agree. Manual algebra: None. Manual calculations: None. Student actions: copy the equation, change = to ~, and read its fitted parameter.",
    purposes: [`Copy both sides of the given equation unchanged, replacing = with ~. ${mapping} Leave it undefined rather than creating a slider: Desmos adjusts it until both sides agree. Read its value under Regression Parameters beneath this same row.`],
    readAnswer: `Read ${fitted} under Regression Parameters. ${regressionReadout} This is the requested ${variable}; no extra graph or evaluation row is needed.`, steps: [],
  };
  const x = toNumber(value);
  const height = toNumber(lhs.constant) + toNumber(lhs.terms.get(variable) ?? { n: BigInt(0), d: BigInt(1) }) * x;
  const span = Math.max(5, Math.abs(x) * 0.2);
  const vertical = Math.max(5, ...[lhs, rhs].map(side => Math.abs(toNumber(side.terms.get(variable) ?? { n: BigInt(0), d: BigInt(1) })) * span));
  if (!Number.isFinite(height) || !Number.isFinite(vertical)) return null;
  const graph: Candidate = {
    ...candidate, techniqueId: "graph-both-sides", strategy: null, rung: 1,
    rows: [left, right].map(side => ({ latex: `y=${rename(side, "x")}`, slider: null, copiesRow: null })),
    result: { ...result, type: "intersection", relatedRows: [2], detail: `Read the intersection's x-coordinate; x represents ${variable}.` },
    graphBounds: { left: x - span, right: x + span, bottom: height - vertical, top: height + vertical },
  };
  const graphExplanation: Explanation = {
    why: "Where the two graphs intersect, the original equation's left and right sides have the same value.",
    handMath: "Concepts: an intersection means the two sides agree. Manual algebra: None. Manual calculations: None. Student actions: enter both sides as graphs, click their intersection, and read its x-coordinate.",
    purposes: [
      `Copy the left side after y=, using x for the original ${variable}. Desmos graphs the left side without expanding it. Enter the right side on the next row.`,
      `Copy the right side after y=, again using x for ${variable}. Desmos graphs it alongside the first row. Click where the two graphs meet and read the x-coordinate.`,
    ],
    readAnswer: `${graphReadout} Thus ${variable}=${answer}. Read x, not the intersection's height.`, steps: [],
  };
  return { candidate, explanation, structure: explanation.why, supportsChoices: true, repairRetriedEntries: true,
    alternatives: [{ candidate: graph, explanation: graphExplanation }] };
}
