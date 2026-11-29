import { polynomialTerms } from "./polynomial-invariants";
import { unwrapMathDelimiters } from "./math-delimiters";

type Row = { latex: string };
const NAME = String.raw`[a-z](?:_\{[a-z0-9]+\}|_[a-z0-9])?`;
const ROOT_LANGUAGE = /\b(?:roots?|zeros?|solutions?)\b/i;
const PRODUCT_LANGUAGE = /\bproduct\b[^.!?]{0,100}\b(?:roots?|zeros?|solutions?)\b|\b(?:roots?|zeros?|solutions?)\b[^.!?]{0,100}\bproduct\b/i;
const clean = (text: string) => unwrapMathDelimiters(text)
  .replace(/[−–]/g, "-")
  .replace(/\\(?:left|right)(?![a-z])/g, "")
  .replace(/\\(?:cdot|times)(?![a-z])/g, "*")
  .replace(/_\{([a-z0-9])\}/g, "_$1")
  .replace(/\s+/g, "");

function factoredRoots(latex: string): { source: string; variable: string; roots: [string, string] }[] {
  const pattern = new RegExp(String.raw`\((${NAME})-(${NAME})\)\*?\(\1-(${NAME})\)`, "g");
  return [...clean(latex).matchAll(pattern)].map(match => ({ source: match[0], variable: match[1], roots: [match[2], match[3]] }));
}

/** Indexing x as x_1 to evaluate a given form at sample inputs is copying,
 * not inventing a factor form. Only the repeated input variable is renamed. */
function sourceContainsFactor(question: string, form: ReturnType<typeof factoredRoots>[number]): boolean {
  const given = clean(question).replace(/\*/g, "");
  const source = form.source.replace(/\*/g, "");
  return given.includes(source) || given.includes(source.replaceAll(form.variable, form.variable.replace(/_.+$/, "")));
}

/** Zero-based rows introducing the root-factor theorem instead of copying it.
 * Supports x, t, x_1, and x_{1}; technique labels do not affect the result. */
export function constructedRootFactors(question: string, rows: readonly Row[]): number[] {
  if (!ROOT_LANGUAGE.test(question)) return [];
  return rows.flatMap((row, index) => factoredRoots(row.latex).some(form => !sourceContainsFactor(question, form)) ? [index] : []);
}

function group(text: string, start: number): { body: string; end: number } | null {
  const opening = text[start], closing = opening === "{" ? "}" : opening === "(" ? ")" : null;
  if (!closing) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === opening) depth++;
    if (text[i] === closing && --depth === 0) return { body: text.slice(start + 1, i), end: i + 1 };
  }
  return null;
}

function quotient(text: string): [string, string] | null {
  let plain = clean(text);
  const assignment = new RegExp(`^${NAME}=`).exec(plain);
  if (assignment) plain = plain.slice(assignment[0].length);
  if (plain.startsWith("\\frac")) {
    const numerator = group(plain, 5);
    const denominator = numerator && group(plain, numerator.end);
    return numerator && denominator && denominator.end === plain.length ? [numerator.body, denominator.body] : null;
  }
  let depth = 0;
  for (let i = 0; i < plain.length; i++) {
    if (plain[i] === "(" || plain[i] === "{") depth++;
    if (plain[i] === ")" || plain[i] === "}") depth--;
    if (plain[i] === "/" && depth === 0) return [plain.slice(0, i), plain.slice(i + 1)];
  }
  return null;
}

/** Zero-based rows that isolate a requested constant by dividing a root
 * product. Numerator names must be established roots (fitted factors or graph
 * coordinate assignments), not merely any two letters in an arithmetic row. */
export function rootProductQuotientRows(question: string, rows: readonly Row[]): number[] {
  if (!PRODUCT_LANGUAGE.test(question)) return [];
  const given = clean(question).replace(/\*/g, "");
  return rows.flatMap((row, index) => {
    const parts = quotient(row.latex);
    if (!parts) return [];
    const numerator = polynomialTerms(parts[0], () => "variable");
    const denominator = polynomialTerms(parts[1], () => "variable");
    if (!numerator || numerator.size !== 1 || !denominator?.size) return [];
    const [[key, coefficient]] = [...numerator];
    const roots = key.split("*");
    if (roots.length !== 2 || roots[0] === roots[1] || coefficient.n !== coefficient.d) return [];
    if ([...denominator.keys()].some(monomial => monomial.split("*").some(name => roots.includes(name))) || ![...denominator.keys()].some(Boolean)) return [];
    const prior = rows.slice(0, index);
    const fitted = prior.some(earlier => factoredRoots(earlier.latex).some(form => form.roots.every(name => roots.includes(name.replace(/_([a-z0-9])/g, "_{$1}")))));
    const graph = prior.some(earlier => new RegExp(`^${NAME}\\([a-z]\\)=`).test(clean(earlier.latex)));
    const assigned = graph && roots.every(name => prior.some(earlier => new RegExp(`^${name.replace(/[{}]/g, "\\$&")}=-?\\d+(?:\\.\\d+)?$`).test(clean(earlier.latex).replace(/_([a-z0-9])/g, "_{$1}"))));
    if (!fitted && !assigned) return [];
    // The same explicit quotient in the question needs no rearrangement.
    const typed = clean(row.latex).replace(new RegExp(`^${NAME}=`), "").replace(/\*/g, "");
    if (given.includes(typed)) return [];
    return [index];
  });
}
