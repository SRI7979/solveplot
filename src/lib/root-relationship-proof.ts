import { polynomialTerms } from "./polynomial-invariants";
import { parseDecimal, rational, toNumber, type Rational } from "./linear-forms";
import { unwrapMathDelimiters } from "./math-delimiters";

const clean = (s: string) => unwrapMathDelimiters(s).replace(/²/g, "^2").replace(/\^\{(\d+)\}/g, "^$1").replace(/[−–]/g, "-").replace(/\\(?:left|right)(?![a-z])/g, "").replace(/\\(?:cdot|times)(?![a-z])/g, "*").replace(/\\sim(?![a-z])/g, "~").trim();
const equal = (a: Rational, b: Rational) => a.n * b.d === b.n * a.d;
const divide = (a: Rational, b: Rational) => rational(a.n * b.d, a.d * b.n);

/** Recognize the complete statement, rather than cutting off unparsed
 * conditions. Coefficients/parameter names are parsed, never matched to a
 * particular example. Both textbook "solutions" and "roots" are supported. */
export function parseRootRelationship(question: string) {
  const text = clean(question).replace(/\s+/g, " ");
  const statement = /^(?:Given:?\s*)?(.+?)\s*=\s*0\s*[,.;]?\s*(?:where\s+|In (?:the given|this) equation,?\s*)([a-z])\s*,?\s*and\s*([a-z]) are positive constants[.;]\s*The product of (?:the |its )?(?:two )?(?:roots|solutions)(?: (?:of|to) (?:the given|this|the) equation)? is:?\s*(.+)$/i.exec(text);
  if (!statement) return null;
  const [, polynomial, a, b, tail] = statement;
  const target = /^([a-z])\s*\(([^.;]+)\)\s*(?:,\s*where ([a-z]) is a constant)?[.;]\s*(?:Find|What is(?: the value of)?)\s+([a-z])(?:\s*\(a constant\))?[?.]?$/i.exec(tail);
  if (!target) return null;
  const [, k, relationship, declared, requested] = target;
  if (requested !== k || (declared && declared !== k) || ![a,b,k].every(name => /^[a-z]$/.test(name))) return null;
  if (new Set([a, b, k, "x"]).size !== 4) return null;
  const role = (name: string) => [a, b, "x"].includes(name) ? "variable" as const : null;
  const terms = polynomialTerms(polynomial, role);
  const denominator = polynomialTerms(relationship, name => [a, b].includes(name) ? "variable" : null);
  const leading = terms?.get("x*x");
  if (!terms || !denominator?.size || !leading || leading.n === BigInt(0)) return null;
  const constant = new Map([...terms].filter(([key]) => !key.split("*").includes("x")));
  if ([...terms.keys()].some(key => key.split("*").filter(n => n === "x").length > 2 || (key.includes("x*x") && key !== "x*x"))) return null;
  // Positive affine relationship never vanishes on the permitted domain.
  if ([...denominator].some(([key, value]) => !["", a, b].includes(key) || value.n < BigInt(0))) return null;
  const [firstKey, firstValue] = [...denominator][0];
  if (!constant.has(firstKey) || constant.size !== denominator.size) return null;
  const ratio = divide(constant.get(firstKey)!, firstValue);
  if ([...denominator].some(([key, value]) => !constant.has(key) || !equal(divide(constant.get(key)!, value), ratio))) return null;
  const exact = divide(ratio, leading);
  return { polynomial, a, b, k, relationship, terms, exact };
}


/** Bounded exact proof plus a precision check of a complete graph-root fit. */
export function proveRootRelationship(question: string, rows: readonly { latex: string }[]) {
  const source = parseRootRelationship(question);
  if (!source || rows.length !== 7) return null;
  const { polynomial, a, b, k, relationship, terms, exact } = source;
  const exactValue = toNumber(exact);
  if (!Number.isFinite(exactValue) || exactValue === 0) return null;
  const role = (name: string) => [a, b, "x"].includes(name) ? "variable" as const : null;
  const normalized = rows.map(row => clean(row.latex).replace(/\s+/g, ""));
  const samples = new Map<string, Rational>();
  for (let i = 0; i < 2; i++) {
    const assignment = /^([a-z])=([0-9]+(?:\.[0-9]+)?)$/.exec(normalized[i]);
    if (!assignment || ![a, b].includes(assignment[1]) || samples.has(assignment[1])) return null;
    const value = parseDecimal(assignment[2]);
    if (!(toNumber(value) > 0 && toNumber(value) <= 1e6)) return null;
    samples.set(assignment[1], value);
  }
  // y=P(x) and f(x)=P(x) expose the same roots. The original polynomial,
  // both copied roots, and the requested relationship still need checking.
  const graph = /^(y|[a-z]\(x\))=(.+)$/.exec(normalized[2]);
  const graphName = graph?.[1].charAt(0);
  if (!graph || !graphName || [a, b, k, "x"].includes(graphName)) return null;
  const graphTerms = polynomialTerms(graph[2], role);
  if (!graphTerms || graphTerms.size !== terms.size || [...terms].some(([key, value]) => !graphTerms.has(key) || !equal(value, graphTerms.get(key)!))) return null;
  const numeric = polynomialTerms(polynomial, name => name === "x" ? "variable" : samples.get(name) ?? null);
  if (!numeric) return null;
  const A = toNumber(numeric.get("x*x") ?? rational(BigInt(0))), B = toNumber(numeric.get("x") ?? rational(BigInt(0))), C = toNumber(numeric.get("") ?? rational(BigInt(0)));
  if (![A, B, C].every(Number.isFinite) || B * B - 4 * A * C <= 0) return null;
  const roots: { name: string; value: number }[] = [];
  for (const row of normalized.slice(3, 5)) {
    const root = /^([a-z])=(-?\d+(?:\.\d+)?)$/.exec(row);
    if (!root || [a, b, k, "x", "y", graphName].includes(root[1]) || roots.some(r => r.name === root[1])) return null;
    const value = Number(root[2]);
    if (!Number.isFinite(value) || value === 0) return null;
    if (Math.abs(A * value * value + B * value + C) > 1e-7 * Math.max(Number.MIN_VALUE, Math.abs(A * value * value), Math.abs(B * value), Math.abs(C))) return null;
    roots.push({ name: root[1], value });
  }
  if (roots[0].value === roots[1].value || Math.abs(roots[0].value + roots[1].value + B / A) > 1e-7 * Math.max(1, Math.abs(B / A))) return null;
  const expectedFit = `${roots[0].name}*${roots[1].name}~${k}(${clean(relationship).replace(/\s+/g, "")})`;
  if (normalized[5].replace(/\*/g, "") !== expectedFit.replace(/\*/g, "") || normalized[6] !== k) return null;
  const numericRelation = polynomialTerms(relationship, name => samples.get(name) ?? null);
  const divisor = numericRelation?.get("");
  const divisorValue = divisor ? toNumber(divisor) : NaN;
  const fittedValue = roots[0].value * roots[1].value / divisorValue;
  if (!(divisorValue > 0) || !Number.isFinite(fittedValue) || Math.abs(fittedValue - exactValue) > 1e-7 * Math.abs(exactValue)) return null;
  const left = Math.min(...roots.map(root => root.value)), right = Math.max(...roots.map(root => root.value));
  const padding = Math.max(1, (right - left) * 0.15);
  const vertex = C - B * B / (4 * A);
  const vertical = Math.max(1, Math.abs(vertex));
  return { exact, exemptRows: new Set([1, 2, 4, 5]), graphBounds: {
    left: left - padding, right: right + padding,
    bottom: Math.min(0, vertex) - vertical * 0.15,
    top: Math.max(0, vertex) + vertical * 0.15,
  } };
}

// Retain the existing import path for offline evaluation fixtures.
export { constructedRootFactors } from "./root-construction-burden";
