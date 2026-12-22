/** Identifies a change of representation, not mathematical validity. Correctness
 * and Desmos preflight remain separate gates. Copying a transformed polynomial
 * saves a row but costs more setup than copying the supplied equations. */
export function graphPreparation(question: string, rows: readonly { latex: string }[], resultType: string): string | null {
  if (resultType !== "x_intercept" || rows.length !== 1) return null;
  const normalize = (text: string) => text.replace(/\\(?:left|right)/g, "").replace(/[{}\s$]/g, "").replace(/²/g, "^2").replace(/³/g, "^3").replace(/[−–]/g, "-");
  const original = normalize(question);
  if ((original.match(/y=/g) ?? []).length < 2) return null;
  const expression = normalize(rows[0].latex).replace(/^y=/, "");
  if (!expression.includes("x") || original.includes(`y=${expression}`)) return null;
  return "Desmo has combined the supplied equations into the expression below. Copy it as shown; its x-intercepts give the shared x-values. You do not need to rearrange the equations yourself.";
}
