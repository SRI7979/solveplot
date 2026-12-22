/**
 * A deliberately narrow, exact check for quadratic expressions whose value is
 * fixed by one linear equation. A fitted point is evidence only after this
 * identity check; a single regression cannot prove invariance on its own.
 */
type Polynomial = { xx: bigint; xy: bigint; yy: bigint; x: bigint; y: bigint; constant: bigint };

function polynomial(source: string): Polynomial | null {
  const text = source.toLowerCase().replace(/\s|\$/g, "").replace(/[−–]/g, "-")
    .replace(/\^\{2\}|²/g, "^2");
  if (!text || /[^\dxy+\-^]/.test(text)) return null;
  const result: Polynomial = { xx: BigInt(0), xy: BigInt(0), yy: BigInt(0), x: BigInt(0), y: BigInt(0), constant: BigInt(0) };
  for (const term of text.match(/[+-]?[^+-]+/g) ?? []) {
    const match = /^([+-]?)(\d*)(x\^2|y\^2|xy|yx|x|y)?$/.exec(term);
    if (!match || (!match[2] && !match[3])) return null;
    const sign = match[1] === "-" ? -BigInt(1) : BigInt(1);
    const coefficient = sign * BigInt(match[2] || "1");
    const key = ({ "x^2": "xx", "y^2": "yy", xy: "xy", yx: "xy", x: "x", y: "y" } as const)[match[3] as "x^2" | "y^2" | "xy" | "yx" | "x" | "y"] ?? "constant";
    result[key] += coefficient;
  }
  return result;
}

function formatTerm(coefficient: bigint, variable: string, first: boolean): string {
  if (coefficient === BigInt(0)) return "";
  const sign = coefficient < BigInt(0) ? "-" : first ? "" : "+";
  const magnitude = coefficient < BigInt(0) ? -coefficient : coefficient;
  return `${sign}${variable && magnitude === BigInt(1) ? "" : magnitude}${variable}`;
}

function formatPolynomial(value: Polynomial, subscript = ""): string {
  const x = `x${subscript}`;
  const y = `y${subscript}`;
  const terms: Array<[bigint, string]> = [
    [value.xx, `${x}^{2}`], [value.xy, `${x}${y}`], [value.yy, `${y}^{2}`],
    [value.x, x], [value.y, y], [value.constant, ""],
  ];
  let output = "";
  for (const [coefficient, variable] of terms) output += formatTerm(coefficient, variable, !output);
  return output || "0";
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== BigInt(0)) [a, b] = [b, a % b];
  return a < BigInt(0) ? -a : a;
}

export type VerifiedConstraintInvariant = {
  constraintRow: string;
  valueRow: string;
  answer: string;
  value: number;
  /** A short exact identity for the explanation, when coefficients permit it. */
  identity: string | null;
};

export function verifiedConstraintInvariant(question: string): VerifiedConstraintInvariant | null {
  // Deliberately reject questions with additional premises, conditions, or an
  // ambiguous transcription. Such cases stay with the ordinary solver.
  const match = /^\s*(?:if|given(?: that)?)\s+([^,?]+),\s*what is (?:the )?value of\s+([^?]+)\?\s*$/i.exec(question);
  if (!match) return null;
  const equation = match[1].split("=");
  if (equation.length !== 2) return null;
  const left = polynomial(equation[0]);
  const right = polynomial(equation[1]);
  const target = polynomial(match[2]);
  if (!left || !right || !target || left.xx || left.xy || left.yy || left.constant ||
      !left.x || !left.y || right.xx || right.xy || right.yy || right.x || right.y ||
      !(target.xx || target.xy || target.yy || target.x || target.y)) return null;
  const a = left.x, b = left.y, c = right.constant;
  const b2 = b * b;
  // Substitute y=(c-ax)/b and compare the x² and x coefficients exactly.
  const quadratic = target.xx * b2 - target.xy * a * b + target.yy * a * a;
  const linear = target.xy * b * c - BigInt(2) * target.yy * a * c + target.x * b2 - target.y * a * b;
  if (quadratic !== BigInt(0) || linear !== BigInt(0)) return null;
  const numerator = target.yy * c * c + target.y * b * c + target.constant * b2;
  const divisor = gcd(numerator, b2);
  const reducedNumerator = numerator / divisor;
  const reducedDenominator = b2 / divisor;
  const value = Number(reducedNumerator) / Number(reducedDenominator);
  if (!Number.isSafeInteger(Number(reducedNumerator)) || !Number.isSafeInteger(Number(reducedDenominator)) || !Number.isFinite(value)) return null;
  const answer = reducedDenominator === BigInt(1) ? String(reducedNumerator) : `${reducedNumerator}/${reducedDenominator}`;
  const constraint = { xx: BigInt(0), xy: BigInt(0), yy: BigInt(0), x: a, y: b, constant: BigInt(0) };
  const alpha = target.xx / (a * a);
  const beta = target.x / a;
  const identity = target.xx % (a * a) === BigInt(0) && target.x % a === BigInt(0) &&
    alpha * a * b * BigInt(2) === target.xy && alpha * b * b === target.yy && beta * b === target.y
    ? (() => {
      const combination = `(${formatPolynomial(constraint)})`;
      const square = formatTerm(alpha, `${combination}^2`, true);
      const linearTerm = formatTerm(beta, combination, !square);
      const constant = formatTerm(target.constant, "", !(square || linearTerm));
      return `${formatPolynomial(target)}=${square}${linearTerm}${constant}`;
    })()
    : null;
  return {
    constraintRow: `${formatPolynomial(constraint, "_{1}")}\\sim${c}`,
    valueRow: formatPolynomial(target, "_{1}"),
    answer,
    value,
    identity,
  };
}

export function isVerifiedInvariantRows(question: string, rows: ReadonlyArray<{ latex: string }>): boolean {
  const verified = verifiedConstraintInvariant(question);
  if (!verified || rows.length !== 2) return false;
  const compact = (value: string) => value.replace(/\s|\\left|\\right/g, "").replace(/\^\{2\}/g, "^2");
  return compact(rows[0].latex) === compact(verified.constraintRow) &&
    compact(rows[1].latex) === compact(verified.valueRow);
}
