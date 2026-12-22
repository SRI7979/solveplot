import type { Candidate } from "./strategy-selection";

const normalize = (text: string) => text.replace(/\\(?:left|right)(?![A-Za-z])|\s+/g, "");

/** Only flat, arithmetic lists. Never rewrite indexing, reducers, function
 * calls, restrictions, tables or nested lists: their vector semantics differ. */
function list(text: string): string[] | null {
  if (!text.startsWith("[") || !text.endsWith("]")) return null;
  const inner = text.slice(1, -1);
  if (/[\[\]]|\\(?:operatorname|sqrt)|[<>:=]|\.{2}|[a-zA-Z]{2,}\(/.test(inner)) return null;
  const parts = inner.split(",");
  if (parts.length < 2 || parts.length > 6 || parts.some(part => !part)) return null;
  const commands = inner.match(/\\[A-Za-z]+/g) ?? [];
  if (commands.some(command => !["\\frac", "\\cdot"].includes(command))) return null;
  return parts;
}

// Signed numbers are tokenized as an operator and magnitude, so replacing a
// magnitude preserves the original sign. Subscripts/exponents are not input
// positions and must stay identical across every component.
const tokens = (text: string) => text.match(/\\[A-Za-z]+|\d+(?:\.\d+)?|./g) ?? [];
function template(parts: string[], variable: string): { text: string; inputs: string[] | null; substitutions: number } | null {
  const rows = parts.map(tokens);
  if (rows.some(row => row.length !== rows[0].length)) return null;
  let inputs: string[] | null = null;
  let substitutions = 0;
  const output: string[] = [];
  for (let i = 0; i < rows[0].length; i++) {
    const column = rows.map(row => row[i]);
    if (column.every(token => token === column[0])) { output.push(column[0]); continue; }
    if (!column.every(token => /^\d+(?:\.\d+)?$/.test(token))) return null;
    // Decline exponent/subscript changes, including brace-wrapped indices.
    if (/[\^_]/.test(rows[0].slice(Math.max(0, i - 2), i).join(""))) return null;
    if (inputs && column.some((token, n) => token !== inputs![n])) return null;
    inputs = column;
    substitutions += parts.length;
    output.push(`(${variable})`);
  }
  return { text: output.join(""), inputs, substitutions };
}

export type VectorizedFit = { inputs: string[]; regression: string; substitutions: number };
/** Syntactic component-by-component equivalence, not a proof that finitely
 * many samples establish a mathematical identity. All original guards still
 * apply to the resulting candidate. No derived constants are introduced. */
export function vectorizeFit(latex: string, variable = "x_{1}"): VectorizedFit | null {
  const sides = normalize(latex).split(/~|\\sim(?![A-Za-z])/);
  if (sides.length !== 2) return null;
  const left = list(sides[0]), right = list(sides[1]);
  if (!left || !right || left.length !== right.length) return null;
  const a = template(left, variable), b = template(right, variable);
  if (!a || !b || (!a.inputs && !b.inputs)) return null;
  if (a.inputs && b.inputs && a.inputs.some((value, i) => value !== b.inputs![i])) return null;
  const inputs = a.inputs ?? b.inputs!;
  if (new Set(inputs).size < 2 || a.substitutions + b.substitutions < 4) return null;
  // A constant vector is preserved explicitly rather than relying on scalar
  // broadcasting differences in the regression engine.
  const rhs = b.inputs ? b.text : `[${right.join(",")}]`;
  const lhs = a.inputs ? a.text : `[${left.join(",")}]`;
  return { inputs, regression: `${lhs}~${rhs}`, substitutions: a.substitutions + b.substitutions };
}

/** Observable repetition burden: constructing several expanded copies of the
 * same equation costs more than typing one copied equation over a shared list.
 * A long original given, ordinary data table, or simple list has no penalty. */
export function repeatedConstructionBurden(rows: readonly { latex: string }[]): number {
  return rows.reduce((sum, row) => sum + (vectorizeFit(row.latex)?.substitutions ?? 0), 0);
}

/** Produce an equivalent competitor, not an in-place rewrite. Keep the old
 * method as a fallback if the new one fails ordinary validation/engine checks.
 * Restrict to a single final regression with a direct parameter readout so
 * later index-dependent consumers and prose references cannot become stale. */
export function sharedInputAlternative(candidate: Candidate): Candidate | null {
  if (candidate.rows.length !== 1 || candidate.rows[0].slider || candidate.result.row !== 1 || candidate.result.relatedRows.length) return null;
  if (candidate.result.type !== 'numeric') return null;
  const all = JSON.stringify(candidate);
  let variable = "";
  for (let i = 1; i <= 9; i++) {
    if (!new RegExp(`x_\\{?${i}\\}?`).test(all)) { variable = `x_{${i}}`; break; }
  }
  if (!variable) return null;
  const fit = vectorizeFit(candidate.rows[0].latex, variable);
  if (!fit) return null;
  const remap = (text: string) => text.replace(/\b(line|row) 1\b/gi, "$1 2");
  return {
    ...candidate,
    ...(candidate.completion ? { completion: { ...candidate.completion, answerBridge: remap(candidate.completion.answerBridge), verification: remap(candidate.completion.verification), unresolved: candidate.completion.unresolved.map(remap) } } : {}),
    ...(candidate.studentWork ? { studentWork: { algebraSteps: candidate.studentWork.algebraSteps.map(remap), factsRequired: candidate.studentWork.factsRequired.map(remap) } } : {}),
    rows: [{ latex: `${variable}=[${fit.inputs.join(",")}]`, slider: null, copiesRow: null }, { latex: fit.regression, slider: null, copiesRow: null }],
    result: { ...candidate.result, row: 2, detail: candidate.result.detail.replace(/\b(line|row) 1\b/gi, "$1 2") },
    // Never erase reported mathematical work: this compiler proves only an
    // equivalent representation, not the absence of other prerequisites.
    cost: { ...candidate.cost },
  };
}
