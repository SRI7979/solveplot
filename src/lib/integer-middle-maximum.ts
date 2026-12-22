import type { Candidate } from "./strategy-selection";
import type { Explanation } from "./solve-cache";
import { unwrapMathDelimiters } from "./math-delimiters";

/** Narrow, source-complete exception: A u²+B u+C with positive integer A,C,B
 * and an unrestricted positive-integer binomial factor q u+r. No constraints
 * on q/r may be silently dropped. Gauss's lemma gives an integer factorization
 * after removing the binomial's content; positivity gives two positive cross
 * products U,V with UV=AC. (U-1)(V-1)>=0 proves U+V<=AC+1. The factors
 * (A u+1)(u+C) attain the bound. This is not a rule for arbitrary max-b tasks. */
export function integerMiddleMaximumPlan(question: string) {
  if (question.length > 4096) return null;
  const text = unwrapMathDelimiters(question).replace(/\\(?:left|right)/g, "").replace(/\^\{(\d+)\}/g, "^$1").replace(/²/g, "^2").replace(/\s+/g, " ").trim();
  const match = /^(\d+)\s*([a-z])\^(\d+)\s*\+\s*([a-z])\s*\2(?:\^(\d+))?\s*\+\s*(\d+)\.?\s*In the given expression,?\s*\4 is a positive integer\.\s*If ([a-z])\s*\2(?:\^(\d+))?\s*\+\s*([a-z]) is a factor of the expression,?\s*(?:where\s+)?\7 and \9 are positive integers,?\s*what is the (?:greatest|maximum) possible value of \4\?$/i.exec(text);
  if (!match) return null;
  const [, a, variable, twicePower, middle, power, c, q, factorPower, r] = match;
  const A = Number(a), C = Number(c), n = Number(power ?? 1);
  if (new Set([variable, middle, q, r]).size !== 4 || ![A, C, n, Number(twicePower)].every(Number.isSafeInteger) || Number(factorPower ?? 1) !== n || A < 1 || C < 1 || n < 1 || n > 50 || Number(twicePower) !== 2*n || !Number.isSafeInteger(A*C+1) || A*C > 1e10) return null;
  const answer = A*C+1;
  const candidate: Candidate = {
    techniqueId: "calculator-arithmetic", strategy: null, rung: 2,
    rows: [{ latex: `${A}\\cdot ${C}+1`, slider: null, copiesRow: null }],
    answer: String(answer), result: { type: "numeric", row: 1, relatedRows: [], value: answer, listIndex: null, answerFrom: "value", choiceLabel: null, detail: `Read the greatest possible ${middle}: leading coefficient times constant term, plus 1.` },
    answerState: null, parameters: [], conditionType: null, distinguishes: null, graphBounds: null,
    cost: { derivationSteps: 1, newPrimitives: 0, oneOffFacts: 1, setupConstructions: 0, manualIterations: 0 },
  };
  const explanation: Explanation = {
    why: `This positive-integer factor family has a shortcut: multiply the leading coefficient by the constant term, then add 1. For a proof, write u=${variable}^${n}. The two positive integer cross products U and V have product ${A}\\cdot ${C}; (U-1)(V-1) is nonnegative, so U+V is at most ${A}\\cdot ${C}+1. The allowed factorization (${A}u+1)(u+${C}) attains that bound.`,
    handMath: `Concepts: recognize the positive-integer factor family with powers ${2*n} and ${n}. Manual algebra: apply the leading-coefficient × constant + 1 shortcut; no expansion or equation solving. Manual calculations: None. Student actions: copy the leading coefficient ${A} and constant term ${C} into the shortcut. Desmos: multiply them and add 1.`,
    purposes: [`The ${A} comes from the leading coefficient and ${C} is the constant term. For this unrestricted positive-integer factor family, their product plus 1 is the greatest middle coefficient; Desmos performs that arithmetic. Read the number beside this row; no regression or graph is needed.`],
    readAnswer: `Read ${answer}: this is the greatest possible value of ${middle}.`, steps: [],
  };
  return { candidate, explanation, structure: "Use the leading-coefficient × constant + 1 shortcut for the unrestricted positive-integer factor family.", supportsChoices: true, refreshSaved: true, repairRetriedEntries: true, discardCalculatorAlternatives: true };
}
