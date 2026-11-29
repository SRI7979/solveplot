import { unwrapMathDelimiters } from "./math-delimiters";
import type { WorkflowCompletion } from "./workflow-completion";

type Problem = { leading: number; middle: number; constant: number; power: number; variable: string };
const plain = (text: string) => unwrapMathDelimiters(text).replace(/²/g, "^2").replace(/⁴/g, "^4")
  .replace(/\^\{(\d+)\}/g, "^$1").replace(/\\(?:left|right)/g, "").replace(/\s+/g, "");

/** Full, bounded grammar. Extra conditions, a different objective, or omitted
 * integer assumptions must decline. This verifier generates NO calculator plan. */
export function integerFactorMinimumProblem(question: string): Problem | null {
  const text = plain(question);
  const names = String.raw`((?:[a-z],){4}(?:and)?[a-z]|(?:[a-z],){3}[a-z]and[a-z])`;
  const before = text.match(new RegExp(`^Forpositiveintegers${names},suppose(.+)\\.(?:Whatisthe|Findthe)(?:minimum|smallest|least)(?:possible)?(?:valueof)?ab[?.]$`));
  const after = text.match(new RegExp(`^(?:Theexpression)?(.+?)(?:,where|where)${names}arepositiveintegers\\.(?:Whatisthe|Findthe)(?:minimum|smallest|least)(?:possible)?(?:valueof)?ab[?.]$`));
  const listed = (before?.[1] ?? after?.[2])?.replace(/and/g, "").replace(/,/g, "");
  if (!listed || [...listed].sort().join("") !== "abcdk") return null;
  const identity = (before?.[2] ?? after?.[1])?.replace(/hasfactors(?:intheform|oftheform)?/, "=");
  const match = identity?.match(/^(\d+)([a-z])\^(\d+)\+(\d+)\2\^(\d+)\+(\d+)=k\(a\2\^(\d+)\+b\)\(c\2\^(\d+)\+d\)$/);
  if (!match || "abcdk".includes(match[2])) return null;
  const [leading, high, middle, power, constant, p, q] = [match[1],match[3],match[4],match[5],match[6],match[7],match[8]].map(Number);
  if (![leading,high,middle,power,constant,p,q].every(Number.isSafeInteger) ||
      high !== 2*power || power !== p || power !== q || power < 1 || power > 12 ||
      leading < 1 || constant < 1 || middle < 1 || leading > 200 || constant > 200 || middle > 10000) return null;
  return { leading, middle, constant, power, variable: match[2] };
}

type Proof = { problem: Problem; witness: Record<string, number>; minimum: number; summary: string };
/** Verify a candidate-supplied witness and exclude every smaller ab exactly.
 * k can be absorbed into c,d for the exclusion test; all arithmetic is bounded
 * safe-integer arithmetic. A numerical regression or a prose claim is never
 * the certificate. No corrected answer or new method is supplied. */
export function verifyFactorMinimum(question: string, completion: WorkflowCompletion | null | undefined, answer: number | null): Proof | null {
  const problem = integerFactorMinimumProblem(question);
  if (!problem || !completion || completion.unresolved.length) return null;
  const witness = Object.fromEntries(completion.witness.map(item => [item.symbol,item.value]));
  if (completion.witness.length !== 5 || Object.keys(witness).sort().join("") !== "abcdk" ||
      !Object.values(witness).every(value => Number.isSafeInteger(value) && value > 0 && value <= 200)) return null;
  const { a,b,c,d,k } = witness;
  const { leading:A, middle:B, constant:C } = problem;
  if (k*a*c !== A || k*(a*d+b*c) !== B || k*b*d !== C || a*b !== answer) return null;
  for (let p=1;p<=A;p++) for (let q=1;q<=C;q++) {
    if (p*q >= a*b || A%p || C%q) continue;
    if (p*(C/q)+q*(A/p) === B) return null;
  }
  return { problem, witness, minimum:a*b,
    summary:`Server exact check: k=${k}, a=${a}, b=${b}, c=${c}, d=${d} reproduces all three printed coefficients with positive integers. Every positive integer pair with ab<${a*b} was excluded by exact divisibility and coefficient equality. This verifies the minimum, not a claim that a plotted root or numerical fit alone proves it.` };
}

/** Bind the exception to an original-form linear fit. A generic nonlinear
 * continuous fit with a correct answer/witness is NOT excused. Both discovery
 * and answer states still undergo the existing real-engine checks. */
export function matchesOriginalFactorFit(proof: Proof, rows: readonly { latex: string; slider?: { min: number; max: number; step: number } | null }[], answerState: { param: string; value: number } | null, resultRow: number | null): boolean {
  const texts = rows.map(row => plain(row.latex).replace(/\\sim\b/g,"~").replace(/_\{([^}]+)\}/g,"_$1"));
  const { leading:A, middle:B, constant:C, power } = proof.problem;
  const { a,b,c,d,k } = proof.witness;
  if (k !== 1 || !answerState || answerState.param !== "b" || answerState.value !== b) return false;
  const slider = rows.findIndex(row => /^b=\d+$/.test(plain(row.latex)));
  if (slider < 0 || !rows[slider].slider || rows[slider].slider!.step !== 1 || rows[slider].slider!.min < 1 || rows[slider].slider!.min > b || rows[slider].slider!.max < b) return false;
  const aRow = texts.indexOf(`a=${a}`);
  const factor = aRow >= 0 ? "a" : a === 1 ? "" : null;
  if (factor === null || texts.some(text => /^[cdk]=/.test(text))) return false;
  const listIndex = texts.findIndex(text => /^(?:[A-Z]|[a-z]_\d+)=/.test(text) && /=\[(?:-?\d+,)*-?\d+\]$/.test(text));
  if (listIndex < 0) return false;
  const [list,literal] = texts[listIndex].split("=");
  const values = literal.slice(1,-1).split(",").map(Number);
  if (values.length < 3 || values.length > 10 || values.some(v => !Number.isSafeInteger(v) || Math.abs(v)>10) || new Set(values.map(v=>v**power)).size < 3) return false;
  const low = power === 1 ? list : `${list}^${power}`;
  const expected = `${A}${list}^${2*power}+${B}${low}+${C}~(${factor}${low}+b)(c${low}+d)`;
  const fitIndex = texts.indexOf(expected);
  if (fitIndex < 0 || resultRow === null || !["b","ab"].includes(texts[resultRow-1])) return false;
  if (texts[resultRow-1] === "b" && a !== 1) return false;
  if (texts[resultRow-1] === "ab" && aRow < 0) return false;
  // Additional literal assignments must not overwrite a checked definition or
  // pre-seed fitted values. Bare fitted readouts are allowed for inspection.
  const allowed = new Set([texts[slider],texts[listIndex],expected,"b","c","d",...(aRow>=0?[`a=${a}`,"ab"]:[])]);
  if (new Set(texts).size !== texts.length || texts.some(text=>!allowed.has(text))) return false;
  return c>0 && d>0;
}

/** The reduced graph is retained only with the complete checked bridge. This
 * does not pretend its negative placeholder roots are real quartic roots. */
export function matchesReducedFactorGraph(proof: Proof, rows: readonly { latex: string }[]): boolean {
  const { leading, middle, constant } = proof.problem;
  return rows.length === 1 && plain(rows[0].latex) === `y=${leading}x^2+${middle}x+${constant}`;
}
