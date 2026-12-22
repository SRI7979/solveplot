import { unwrapMathDelimiters } from "./math-delimiters";

const plain = (text: string) => unwrapMathDelimiters(text)
  .replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁴/g, "^4")
  .replace(/\^\{(\d+)\}/g, "^$1");
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;

/** Retrieval hypothesis only. Powers can belong to different expressions or
 * sit inside a rational function: this never certifies a substitution, domain,
 * factorization, answer, or preferred method. The model must check all terms. */
export function hasRepeatedPowerCue(question: string): boolean {
  const powers = new Map<string, number[]>();
  for (const match of plain(question).matchAll(/\b([a-z])\s*\^\s*(\d+)\b|(?<=[\d)])([a-z])\s*\^\s*(\d+)\b/g)) {
    const variable = match[1] ?? match[3];
    const power = Number(match[2] ?? match[4]);
    if (power < 2 || power > 100 || !Number.isInteger(power)) continue;
    powers.set(variable, [...(powers.get(variable) ?? []), power]);
  }
  return [...powers.values()].some(values => {
    const distinct = [...new Set(values)];
    return distinct.length >= 2 && distinct.reduce(gcd) > 1;
  });
}

/** A reciprocal coefficient condition introduced for an integer factor
 * search embodies coefficient matching/elimination. It is not free because
 * the lists are automatic. Only this observable construction is charged;
 * lists, large ranges, fractions, and supplied reciprocal formulas are not. */
export function reciprocalFactorConstruction(question: string, rows: readonly { latex: string }[]): boolean {
  if (!/\bfactors?\b|\bfactori[sz]/i.test(question) &&
      !/\([^()]*[a-z][^()]*\)\s*\([^()]*[a-z][^()]*\)/i.test(question)) return false;
  const clean = (text: string) => plain(text).replace(/\s+|\\(?:left|right)/g, "")
    .replace(/\\frac\{([a-zA-Z](?:_\{?[\da-z]+\}?)?)\}\{([a-zA-Z](?:_\{?[\da-z]+\}?)?)\}/g, "$1/$2");
  const given = clean(question);
  const name = String.raw`[a-zA-Z](?:_\{?[\da-z]+\}?)?`;
  const pattern = new RegExp(String.raw`(${name})/(${name})\+\2/\1`, "g");
  return rows.some(row => [...clean(row.latex).matchAll(pattern)].some(match =>
    match[1] !== match[2] && !given.includes(match[0])));
}
