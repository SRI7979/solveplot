import { affineForm, determinedValue, differenceForm, rational, toNumber, type AffineForm, type Rational } from "./linear-forms";
import { polynomialTerms } from "./polynomial-invariants";
import { dataColumn } from "./desmos-data-table";
import type { Candidate } from "./strategy-selection";
import { unwrapMathDelimiters } from "./math-delimiters";

const zero = rational(BigInt(0));
const exactText = (r: Rational) => r.d === BigInt(1) ? String(r.n) : `${r.n}/${r.d}`;
const compact = (s: string) => s.replace(/\\(?:left|right)|\s|\$/g, "").replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, "$1/$2").replace(/\((-?\d+\/\d+)\)/g, "$1");
/** Match the whole printed equation, including inline screenshot transcripts.
 * Never accept a substring of a longer coefficient, expression, or equality. */
export function copiedEquation(question: string, expression: string): boolean {
  const normalize = (s: string) => unwrapMathDelimiters(s).replace(/\\(?:left|right)/g, "")
    .replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, "$1/$2").replace(/\((-?\d+\/\d+)\)/g, "$1");
  const text = normalize(question);
  const needle = normalize(expression).replace(/\s/g, "");
  if (!needle.includes("=")) return false;
  const spans = [...question.matchAll(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$?([^$]+)\$\$?/g)];
  if (spans.some(m => compact(normalize(m[1] ?? m[2] ?? m[3])) === needle)) return true;
  const pattern = [...needle].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
  for (const match of text.matchAll(new RegExp(pattern, "g"))) {
    const before = text.slice(0, match.index), after = text.slice(match.index! + match[0].length);
    if (/[\w.+*/^=\\-]$/.test(before) || /^(?:[\w+*/^=\\-]|\.\d)/.test(after)) continue;
    // Spaces do not split an arithmetic expression. A new equation or prose
    // may follow, but +2, =..., or a numeric multiplier may not be ignored.
    if (/[\d+*/^=\\-][ \t]+$/.test(before) || /^[ \t]*[+*/^=\\-]/.test(after) || /^[ \t]+\d/.test(after)) continue;
    return true;
  }
  return false;
}
const copied = copiedEquation;
const literal = (s: string) => affineForm(s, () => null)?.constant ?? null;
const equal = (a: Rational, b: Rational) => a.n === b.n && a.d === b.d;
const near = (a: Rational, b: Rational) => Math.abs(toNumber(a) - toNumber(b)) <= 1e-10 * Math.max(1, Math.abs(toNumber(b)));
const equation = (s: string): AffineForm | null => {
  const sides = s.split("=");
  if (sides.length !== 2) return null;
  const role = (n: string) => n === "x" || n === "y" ? "variable" as const : null;
  const a = affineForm(sides[0], role), b = affineForm(sides[1], role);
  return a && b ? differenceForm(a, b) : null;
};

/** Proves the provenance of two clicked intercepts of a copied affine graph.
 * This CERTIFIES an already-generated workflow; it never generates one. Exact
 * arithmetic is used after a bounded decimal match to a proven intercept.
 * Approximate measurements, nonlinear curves, arbitrary samples, and a model
 * other than the copied second equation do not receive this certificate. */
export function certifyGraphPointData(question: string, candidate: Candidate): {
  candidate: Candidate; evidence?: string; issue?: string; verifiedRows?: number[]; coincidentFitVerified?: boolean;
} {
  if (/approx|estimate|best.fit|measur/i.test(question)) return { candidate };
  for (let i = 1; i < candidate.rows.length - 2; i++) {
    const x = dataColumn(candidate.rows[i].latex), y = dataColumn(candidate.rows[i + 1].latex);
    if (!x || !y || !x.latex.startsWith("x_") || y.latex !== x.latex.replace(/^x/, "y") || x.values.length !== 2 || y.values.length !== 2) continue;
    const source = candidate.rows.slice(0, i).find(row => copied(question, row.latex) && equation(row.latex));
    if (!source) continue;
    const graph = equation(source.latex)!;
    const A = graph.terms.get("x"), B = graph.terms.get("y");
    if (!A || !B || !graph.constant.n) continue; // both intercepts must exist and differ
    const intercept = (coefficient: Rational) => rational(-graph.constant.n * coefficient.d, graph.constant.d * coefficient.n);
    const options = [[zero, intercept(B)], [intercept(A), zero]];
    const points: Rational[][] = [];
    let changed = false;
    for (let n = 0; n < 2; n++) {
      const a = literal(x.values[n]), b = literal(y.values[n]);
      if (!a || !b) break;
      const point = options.find(p => (equal(a, p[0]) || (/\d\.\d{6,}/.test(x.values[n]) && near(a, p[0]))) &&
        (equal(b, p[1]) || (/\d\.\d{6,}/.test(y.values[n]) && near(b, p[1]))));
      if (!point) break;
      changed ||= x.values[n] !== exactText(point[0]) || y.values[n] !== exactText(point[1]);
      points.push(point);
    }
    if (points.length !== 2 || equal(points[0][0], points[1][0])) continue;
    let rows = candidate.rows.map(row => ({ ...row }));
    rows[i].latex = `${x.latex}=[${points.map(p => exactText(p[0])).join(",")}]`;
    rows[i + 1].latex = `${y.latex}=[${points.map(p => exactText(p[1])).join(",")}]`;
    let answer = candidate.answer;
    let result = candidate.result;
    let completion = candidate.completion;
    let coincidentFitVerified = false;
    let evidence = `SolvePlot checked the intercepts of ${source.latex} exactly: ${points.map(p => `(${p.map(exactText).join(", ")})`).join(" and ")}. Desmos may label these with rounded decimals; use the exact table cells supplied here.`;
    if (/infinit(?:e|ely).*solutions/i.test(question)) {
      const fit = rows.slice(i + 2).find(row => /~|\\sim/.test(row.latex) && row.latex.includes(x.latex) && row.latex.includes(y.latex));
      const model = fit?.latex.replaceAll(x.latex, "x").replaceAll(y.latex, "y").replace(/\\sim|~/, "=")
        .replace(/=\s*\[\s*([a-z])\s*,\s*\1\s*\]\s*$/, "=$1").replace(/\\cdot|\*/g, "");
      const requested = /(?:find|what is)(?: the value of)?\s+([a-z])\b/i.exec(unwrapMathDelimiters(question))?.[1];
      if (model && requested && copied(question, model)) {
        const sides = model.split("=");
        const polynomials = sides.map(s => polynomialTerms(s, () => "variable"));
        const linear = polynomials.every(p => p && [...p.keys()].every(key => key.split("*").filter(n => n === "x" || n === "y").length <= 1));
        // A zero equation contains every point but is not the same line.
        // Require a fixed nonzero coordinate coefficient in the copied model.
        const modelTerms = polynomialTerms(`(${sides[0]})-(${sides[1]})`, () => "variable");
        const nondegenerate = ["x", "y"].some(axis => Boolean(modelTerms?.get(axis)?.n) &&
          [...(modelTerms?.keys() ?? [])].every(key => key === axis || !key.split("*").includes(axis)));
        if (linear && nondegenerate) {
          const conditions = points.map(point => {
            const role = (n: string) => n === "x" ? point[0] : n === "y" ? point[1] : "variable" as const;
            const left = affineForm(sides[0], role), right = affineForm(sides[1], role);
            return left && right ? differenceForm(left, right) : null;
          });
          const target = affineForm(requested, () => "variable")!;
          const value = conditions.every(c => c !== null) ? determinedValue(conditions, target) : null;
          const claimed = literal(answer.replace(/\$/g, ""));
          if (value && claimed) {
            if (!near(claimed, value)) return { candidate, issue: "The claimed answer disagrees with the exact fit of the copied line through its two distinct intercepts." };
            answer = exactText(value);
            coincidentFitVerified = true;
            evidence += ` The copied second equation is affine in x and y, and these two distinct points uniquely determine ${requested}=${answer}; this is an internal exact check, not student algebra or an observed calculator display.`;
            const fitIndex = rows.indexOf(fit!);
            const tail = rows.slice(fitIndex + 1);
            // Remove only a trailing redraw of this proved model. Never cut
            // a different graph, numeric readout, slider, or downstream fit.
            if (candidate.answerState === null && tail.length > 0 &&
                tail.every(row => !row.slider && !row.copiesRow && compact(row.latex) === compact(model))) {
              rows = rows.slice(0, fitIndex + 1);
              result = { ...result, type: "numeric", row: fitIndex + 1, relatedRows: [],
                value: toNumber(value), listIndex: null, answerFrom: "value",
                detail: `Read the fitted parameter ${requested} under the regression in row ${fitIndex + 1}.` };
              if (completion) completion = { ...completion,
                answerBridge: result.detail,
                verification: "Two distinct exact points on the original line also satisfy the nondegenerate copied linear model; the lines coincide.",
              };
            }
          }
        }
      }
    }
    return { candidate: { ...candidate, rows, answer, result, completion }, coincidentFitVerified, verifiedRows: [i + 1, i + 2], evidence: `${evidence}${changed ? " Rounded/copied coordinates were restored to their proved exact fractions." : ""}` };
  }
  return { candidate };
}

/** Repeated coordinate substitution into fitted expressions is construction,
 * even if the model reports no work. Literal copied systems and data columns
 * receive no penalty merely for using regression. */
export function pointSubstitutionBurden(rows: readonly { latex: string }[]): number {
  const functions = new Set(rows.flatMap(row => {
    const match = /^\s*([a-z])\s*\(x\)\s*=/.exec(row.latex);
    return match ? [match[1]] : [];
  }));
  return rows.some((row, index) => rows.slice(0, index).some(source => {
    const graph = equation(source.latex);
    return graph?.terms.has("x") && graph.terms.has("y");
  }) && /\[.*(?:~|\\sim)/.test(row.latex) &&
    [...row.latex.matchAll(/([a-z])\s*\(\s*-?(?:\d+(?:\.\d+)?(?:\/\d+)?|\\frac\{\d+\}\{\d+\})\s*\)/g)].filter(match => !functions.has(match[1])).length >= 2) ? 1 : 0;
}

/** Lift an existing repeated-coordinate fit into the copied model + native
 * table. This is a representation change, not an answer-seeded family plan:
 * both bracket entries must reconstruct the SAME printed equation, and the
 * existing exact-data certificate must independently prove the target. */
export function copiedTableAlternative(question: string, original: Candidate): Candidate | null {
  if (original.answerState || original.rows.some(r => r.slider) || !pointSubstitutionBurden(original.rows)) return null;
  const source = original.rows.find(r => copied(question, r.latex) && equation(r.latex));
  if (!source) return null;
  const graph = equation(source.latex)!;
  const A = graph.terms.get("x"), B = graph.terms.get("y");
  if (!A?.n || !B?.n || !graph.constant.n) return null;
  const intercept = (v: Rational) => exactText(rational(-graph.constant.n * v.d, graph.constant.d * v.n));
  const points = [["0", intercept(B)], [intercept(A), "0"]];
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const row of original.rows) {
    const substituted = row.latex.replace(/\\(?:left|right)|\s|\$/g, "").replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, "$1/$2");
    const fit = /^\[([^\[\]]+)\](?:~|\\sim)\[([a-z]),\2\]$/.exec(substituted);
    if (!fit) continue;
    const entries = fit[1].split(",");
    if (entries.length !== 2) continue;
    for (const ordered of [points, [...points].reverse()]) {
      const models = entries.map((entry, i) => entry
        .replaceAll(`(${ordered[i][0]})`, "x")
        .replace(new RegExp(`(?<![\\w./])${escape(ordered[i][1])}(?![\\w./])`, "g"), "y"));
      if (models[0] !== models[1] || !models[0].includes("x") || !models[0].includes("y")) continue;
      const model = `${models[0]}=${fit[2]}`;
      if (!copied(question, model)) continue;
      const requested = /(?:find|what is)(?: the value of)?\s+([a-z])\b/i.exec(unwrapMathDelimiters(question))?.[1];
      if (!requested) continue;
      const candidate: Candidate = { ...original, techniqueId: "parameter-regression", strategy: 61, rung: 4,
        rows: [source.latex, `x_{1}=[${ordered.map(p => p[0]).join(",")}]`, `y_{1}=[${ordered.map(p => p[1]).join(",")}]`,
          `${models[0].replaceAll("x", "x_{1}").replaceAll("y", "y_{1}")}~[${fit[2]},${fit[2]}]`].map(latex => ({ latex, slider: null, copiesRow: null })),
        cost: { derivationSteps: 0, newPrimitives: 1, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 },
        studentWork: { algebraSteps: [], factsRequired: [] },
        result: { ...original.result, type: "numeric", row: 4, relatedRows: [], listIndex: null, answerFrom: "value",
          detail: `Read the fitted parameter ${requested} under the regression in row 4.` },
        completion: null,
      };
      const proof = certifyGraphPointData(question, candidate);
      if (proof.coincidentFitVerified && !proof.issue) return proof.candidate;
    }
  }
  return null;
}
