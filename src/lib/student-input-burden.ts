/**
 * Conservative, deterministic floors for student setup work. This complements
 * (rather than replaces) the model's reported costs: a short row isn't free
 * if the student must invent an input before Desmos can do anything.
 *
 * Keep the detector narrow. Derived constants and invalid rows are handled by
 * existing validators; this only prices extra typing and chosen scalar inputs.
 */
export type StudentRow = { latex: string };

export const STUDENT_INPUT_BURDEN_VERSION = "student-input-burden-v2";

function sourceContainsNumber(source: string, value: string): boolean {
  // Compare complete numeric literals, preserving signs and accepting equivalent
  // decimal spellings. Mere occurrence is a heuristic, not provenance proof.
  const literals = source.replace(/[−–]/g, "-").match(/[-+]?(?:\d+(?:\.\d+)?|\.\d+)/g) ?? [];
  return literals.some((literal) => Number(literal) === Number(value));
}

export function measuredSetupFloor(
  rows: readonly StudentRow[],
  question: string,
  choices: readonly { label: string; text: string }[] | null,
): number {
  const supplied = [question, ...(choices ?? []).map((choice) => choice.text)].join(" ");
  let inventedScalars = 0;
  let unwieldyRows = 0;
  for (const { latex } of rows) {
    const typed = latex.replace(/[−–]/g, "-").replace(/\\left|\\right|\s/g, "");
    // Only literal assignments count here. A fitted coefficient, expression,
    // or coordinate read from Desmos is NOT assumed to be student-invented.
    const chosen = typed.match(/^[a-zA-Z](?:_\{?\d+\}?)?=([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/);
    if (chosen && !sourceContainsNumber(supplied, chosen[1])) inventedScalars += 1;
    if (typed.length > 170) unwieldyRows += 2;
    else if (typed.length > 100) unwieldyRows += 1;
  }
  // A single chosen test value has a real setup cost but is not forbidden;
  // penalize excessive expansion without making character count dominant.
  return Math.min(4, inventedScalars * 2 + unwieldyRows);
}
