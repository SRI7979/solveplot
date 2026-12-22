import { integerMiddleMaximumPlan } from "./integer-middle-maximum";
import { directEquationPlan } from "./direct-equation-plan";
import { rootProductPlan } from "./root-product-plan";
import { parallelLinesPlan } from "./parallel-lines-plan";
import { conditionBoundaryPlan } from "./condition-boundary-plan";
import { constrainedRewriteBurden } from "./constrained-polynomial";
import { isOriginalInvariantGraph } from "./invariant-graph";
import { createHash } from "node:crypto";
import type { CacheEntry, Explanation } from "./solve-cache";
import { parseNumber } from "./answer-consistency";
import { selectMethods, type Candidate, type CandidatesResponse } from "./strategy-selection";
import { repairCachedTwoFactorForms, repairTwoFactorForms, twoFactorFormsPlan } from "./two-factor-forms";
import { linearSystemPlan } from "./linear-system-plan";
import { relativePositionPlan } from "./relative-positions";
import { quadraticRootFormPlan } from "./quadratic-root-form";
import { affineInvariantPlan } from "./affine-invariant-plan";
import { proposedSolutionsPlan } from "./proposed-solutions-plan";
import { unwrapMathDelimiters } from "./math-delimiters";
import { presentMethod } from "./method-presentation";
import type { AnswerChoice, Solution } from "./solver-schema";

export type NativePlan = {
  candidate: Candidate; explanation: Explanation; structure: string; discard?: Candidate["techniqueId"][];
  alternatives?: { candidate: Candidate; explanation: Explanation }[];
  supportsChoices?: boolean;
  /** Roman-numeral combinations already mapped by an exact source proof. */
  choiceMapped?: boolean;
  repairRetriedEntries?: boolean;
  refreshSaved?: boolean;
  discardCalculatorAlternatives?: boolean;
  preserveInvariantAlternatives?: boolean;
  alternativeCostFloor?: { derivationSteps: number; oneOffFacts: number; insideQuadraticOnly?: boolean; coefficientReadoutName?: string };
};

function compact(question: string): string {
  return question.replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/⁴/g, "^4")
    .replace(/\^\{(\d+)\}/g, "^$1").replace(/\\(?:left|right|cdot)/g, "")
    .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)").replace(/\$/g, "").replace(/\s+/g, "");
}

const numberText = (value: number) => String(Number(value.toPrecision(12)));
const term = (value: number) => value < 0 ? String(value) : `+${value}`;
const cost = (derivationSteps = 0, oneOffFacts = 0) => ({ derivationSteps, oneOffFacts, newPrimitives: 0, setupConstructions: 0, manualIterations: 0 });
function candidate(techniqueId: Candidate["techniqueId"], rows: string[], answer: number, detail: string): Candidate {
  return {
    techniqueId, strategy: null, rung: 4, rows: rows.map(latex => ({ latex, slider: null, copiesRow: null })),
    answer: numberText(answer), result: { type: "numeric", row: rows.length, relatedRows: [], value: answer, listIndex: null, answerFrom: "value", choiceLabel: null, detail },
    answerState: null, parameters: [], conditionType: null, distinguishes: null, graphBounds: null, cost: cost(),
  };
}

/** A complete numeric-root family. The sign proof covers every allowed a;
 * trying a few slider stops would not establish an unbounded minimum. */
function integerQuadraticRootMinimum(question: string): NativePlan | null {
  const text = compact(question);
  const match = text.match(/^Thefunctionfisdefinedbyf\(x\)=ax\^2\+bx\+c,wherea,b,andcareconstants\.Theequationf\(x\)=0hassolutionsx=([+-]?\d+)andx=([+-]?\d+)\.Ifaisanintegergreaterthan(\d+),whatistheleastpossiblevalueofa\+b\?$/i);
  if (!match || /[ABCFX]/.test(text)) return null;
  const [r, s, lower] = match.slice(1).map(Number);
  if (![r, s, lower].every(Number.isSafeInteger) || r === s ||
      Math.max(Math.abs(r), Math.abs(s), lower) > 1000) return null;
  const multiplier = 1 - r - s;
  // A negative multiplier has no least value as a grows without bound.
  if (multiplier <= 0) return null;
  const leastA = lower + 1;
  const answer = multiplier * leastA;
  const rows = [`a=${leastA}`, `[a(${r})^2+b(${r})+c,a(${s})^2+b(${s})+c]\\sim[0,0]`, "a+b"];
  const plan = candidate("bracket-regression", rows, answer, "The least possible a+b from the fitted coefficients");
  // The monotonicity fact is required by every method, but the student does
  // not expand factors or derive b before entering the regression.
  plan.cost = cost(0, 1);
  return {
    candidate: plan, supportsChoices: true, refreshSaved: true, repairRetriedEntries: true,
    alternativeCostFloor: { derivationSteps: 1, oneOffFacts: 1 },
    structure: "Two zero conditions determine the remaining coefficients once the least positive integer scale is fixed.",
    explanation: {
      why: `Both given roots make the quadratic zero. Let Desmos fit b and c to those two conditions. The roots imply b=${-r-s}a, so a+b=${multiplier}a. Since ${multiplier} is positive, the smallest allowed integer a=${leastA} gives the global minimum.`,
      handMath: `Choose a=${leastA}, the first whole number allowed by the question. Since a+b is ${multiplier} times a and ${multiplier} is positive, every larger a makes the answer larger.`,
      readAnswer: `Read line 3: ${answer} is the least possible value of a+b.`, steps: [],
      purposes: [
        `Set a to ${leastA}, the smallest whole number the question allows. A larger a would make a+b larger, so this is the value to use for the minimum.`,
        "Both given roots must make the function equal 0. The ~ sign asks Desmos to adjust b and c until both results are 0, so you do not have to solve for them by hand.",
        "Add a to the b value Desmos found. The number beside this row is a+b, which is what the question asks for.",
      ],
    },
  };
}

/** Two printed zeros and an integer leading coefficient determine every
 * possible a+b. Keep the wording match complete: an omitted or additional
 * condition could change the answer, and choices must be numeric and unique. */
function integerQuadraticRootChoices(
  question: string,
  choices: readonly AnswerChoice[] | null | undefined,
): NativePlan | null {
  if (!choices || choices.length < 2 || choices.length > 8) return null;
  let plain = question.replace(/\$/g, "").replace(/[−–]/g, "-")
    .replace(/²/g, "^2").replace(/\^\{2\}/g, "^2")
    .replace(/\\(?:left|right)/g, "").replace(/\s+/g, " ").trim();
  // Some screenshot transcriptions repeat the choices after the question.
  // Strip only the exact supplied list; any other trailing condition declines.
  const listedChoices = ` Answer choices: ${choices.map(({ label, text }) => `${label}) ${text}`).join(", ")}`;
  const bareChoices = ` ${choices.map(({ label, text }) => `${label}) ${text}`).join(", ")}`;
  for (const suffix of [listedChoices, bareChoices]) {
    if (plain.toLowerCase().endsWith(suffix.toLowerCase())) {
      plain = plain.slice(0, -suffix.length);
      break;
    }
  }
  const match = plain.match(/^A quadratic function f is defined by f\(x\)\s*=\s*a\s*x\^2\s*\+\s*b\s*x\s*\+\s*c,\s*where a is an integer greater than 1\.\s*The graph of y\s*=\s*f\(x\) in the xy-plane has x-intercepts at \(\s*(-?\d+)\s*,\s*0\s*\) and \(\s*(-?\d+)\s*,\s*0\s*\)\.\s*Which of the following could be the value of a\s*\+\s*b\?$/i);
  if (!match) return null;
  const leftRoot = Number(match[1]), rightRoot = Number(match[2]);
  const factor = 1 - leftRoot - rightRoot;
  if (!Number.isSafeInteger(leftRoot) || !Number.isSafeInteger(rightRoot) ||
      leftRoot === rightRoot || Math.max(Math.abs(leftRoot), Math.abs(rightRoot)) > 100 ||
      !Number.isSafeInteger(factor) || factor === 0) return null;
  const values = choices.map((choice) => parseNumber(choice.text));
  if (new Set(choices.map((choice) => choice.label.toUpperCase())).size !== choices.length ||
      values.some((value) => value === null || !Number.isSafeInteger(value))) return null;
  const numeric = values as number[];
  const possible = numeric.map((value, index) => ({ value, index, a: value / factor }))
    .filter(({ a }) => Number.isSafeInteger(a) && a > 1);
  if (possible.length !== 1) return null;
  // The list must cover every integer a that could produce one of the supplied
  // magnitudes. A very long list is better left to ordinary model solving.
  const upper = Math.max(10, Math.ceil(Math.max(...numeric.map(Math.abs)) / Math.abs(factor)));
  if (upper > 12) return null;
  const answer = possible[0];
  const factorAt = (root: number) => root < 0 ? `(x+${-root})` : root > 0 ? `(x-${root})` : "x";
  const rows = [`a=[2...${upper}]`, `f(x)=a${factorAt(leftRoot)}${factorAt(rightRoot)}`, "f(1)-f(0)"];
  const plan = candidate("integer-list-filter", rows, answer.value, "The list entry equal to the matching answer choice");
  plan.result = { ...plan.result, type: "list_entry", row: 3, listIndex: answer.a - 1, choiceLabel: choices[answer.index].label };
  plan.cost = cost(1, 1);
  return {
    candidate: plan,
    supportsChoices: true,
    discard: ["answer-choice-list", "three-point-regression", "parameter-regression", "slider-condition"],
    alternativeCostFloor: { derivationSteps: 1, oneOffFacts: 1, coefficientReadoutName: "a" },
    structure: "The two x-intercepts fix the quadratic up to its integer leading coefficient; evaluate every relevant coefficient in Desmos.",
    explanation: {
      why: `A quadratic with zeros ${leftRoot} and ${rightRoot} has the form in row 2. Row 1 gives its leading coefficient every integer value from 2 to ${upper}. For any quadratic ax^2+bx+c, f(1)-f(0)=a+b, so row 3 displays all those possible sums without expanding the factors. The bound ${upper} covers every supplied choice: larger positive integers give a sum whose magnitude exceeds every choice.`,
      handMath: `Concepts: each root makes one factor zero; a keeps the original scale. Manual algebra: build ${factorAt(leftRoot)} and ${factorAt(rightRoot)} from the roots, and recognize f(1)=a+b+c and f(0)=c, so subtracting cancels c. Manual calculations: None. Desmos: evaluates f(1)-f(0) for every listed a; you compare the results with the choices.`,
      readAnswer: `Read entry ${answer.a - 1} of row 3: ${answer.value}. It matches choice ${choices[answer.index].label}) ${choices[answer.index].text}. The other listed choices do not appear among the possible sums.`,
      steps: [],
      purposes: [
        `The question allows whole-number a values greater than 1, so the list starts at 2; the three dots include every integer through ${upper}. Desmos stores these values to try them together in row 2. The upper limit covers all choices because larger a values make a+b too large in magnitude to match them. Next enter the function that will use this list.`,
        `The given roots ${leftRoot} and ${rightRoot} supply the factors ${factorAt(leftRoot)} and ${factorAt(rightRoot)}, each of which becomes zero at its root. Multiplying them by the original leading coefficient a keeps the required scale, so Desmos draws one possible quadratic for every a in row 1. Next use row 3 to read a+b from each curve without expanding those factors.`,
        `Using 1 in the original function gives f(1)=a+b+c, while using 0 gives f(0)=c. Subtracting cancels c, so Desmos calculates a+b for each value of a from row 1, in the same order. Compare the displayed list with the choices; entry ${answer.a - 1} is the match.`,
      ],
    },
  };
}

/** Fit the inside of a radical, then click its roots; never infer b by hand. */
function radicalRoots(question: string): NativePlan | null {
  const text = compact(question);
  if (!/h\(x\)=-(?:sqrt\(x\^2\+bx\+c\)|√\(x\^2\+bx\+c\))/.test(text) ||
      !/h\(m\)=0/.test(text) || !/greatest\s+(?:possible\s+)?value\s+of\s+m/i.test(question)) return null;
  const point = text.match(/\((\d+(?:\.\d+)?),0\)/);
  const intercept = text.match(/\(0,-(?:sqrt\((\d+)\)|√(\d+))\)/);
  if (!point || !intercept) return null;
  const root = Number(point[1]), constant = Number(intercept[1] ?? intercept[2]);
  if (root <= 0 || constant <= 0 || !Number.isFinite(constant / root)) return null;
  const answer = Math.max(root, constant / root);
  const plan = candidate("bracket-regression", ["f(x)=x^2+bx+c", `[f(${root}),f(0)]\\sim[0,${constant}]`], answer, "Click the rightmost x-intercept of f; the radical has the same zeros");
  plan.result = { ...plan.result, type: "x_intercept", row: 1, relatedRows: [2], value: null, answerFrom: "reasoning" };
  plan.graphBounds = { left: -1, right: answer * 1.15 + 1, bottom: -Math.max(10, constant), top: Math.max(10, constant / 2) };
  plan.cost = cost(1);
  return { candidate: plan, alternativeCostFloor: { derivationSteps: 1, oneOffFacts: 0, insideQuadraticOnly: true }, structure: "A radical's zeros are the zeros of its inside; fit that quadratic from the two given points.", explanation: {
    why: `A square root is zero exactly when its inside is zero. Call that inside f and let Desmos find b and c so it has the values supplied by the two given points. Clicking f's rightmost x-axis crossing gives the greatest m because f and h are zero at the same inputs.`,
    handMath: `Concepts: a square root is zero when its inside is zero. Manual algebra: convert h(${root})=0 to f(${root})=0; at x=0, squaring the given height -sqrt(${constant}) gives f(0)=${constant}. Manual calculations: None. Desmos: fits b and c from those values and graphs the quadratic; you click its largest root.`,
    readAnswer: `Click the rightmost x-intercept of row 1 and read its x-coordinate, ${numberText(answer)}. At that input f is zero, so h is also zero; this is the greatest m.`, steps: [],
    purposes: [
      "The name f stands for the expression inside the question's square root; x, b, and c keep their original meanings. A square root is zero exactly when its inside is zero, so f has the same zero inputs as h. Desmos will graph f once row 2 supplies b and c; enter that row next.",
      `The given point (${root},0) makes f(${root})=0; the point at x=0 has height -sqrt(${constant}), whose square gives f(0)=${constant}. The brackets pair those two inputs with their required results in the same order. The ~ asks Desmos to adjust b and c until both pairs match, completing the graph in row 1. Click that graph's rightmost x-axis crossing to find the greatest zero.`,
    ],
  } };
}

/** A declaration must make every factor parameter positive and integral. */
function hasPositiveIntegerFactorParameters(question: string): boolean {
  const list = String.raw`((?:[a-z]\s*,\s*){4}(?:and\s+)?[a-z]|(?:[a-z]\s*,\s*){3}[a-z]\s+and\s+[a-z])`;
  const prefix = question.match(new RegExp(String.raw`\bpositive\s+integers?\s+${list}\b`, "i"));
  const suffix = question.match(new RegExp(String.raw`\b${list}\s+are\s+positive\s+integers?\b`, "i"));
  const names = (prefix ?? suffix)?.[1]?.replace(/\band\b/gi, "").match(/\b[a-z]\b/gi);
  return names?.length === 5 && new Set(names.map((name) => name.toLowerCase())).size === 5 &&
    [..."abcdk"].every((name) => names.some((given) => given.toLowerCase() === name));
}

/** The shared-zero trick searches integer binomial factors, not continuous fits. */
function minimumFactorProduct(question: string): NativePlan | null {
  const text = compact(question);
  if (!hasPositiveIntegerFactorParameters(question.replace(/\$/g, "")) ||
      !/(?:smallest|minimum|least)\s+(?:possible\s+)?value\s+of\s+a\s*b\b/i.test(question.replace(/\$/g, ""))) return null;
  // Require the full stated identity (or the older "has factors" wording).
  // A polynomial merely mentioned elsewhere in the question is not enough to
  // determine the factor product; the factor powers must match its middle term.
  const identity = text.match(/(\d+)x\^(\d+)\+(\d+)x\^(\d+)\+(\d+)(?:=|hasfactors)(?:\(k\)|k)\(ax\^(\d+)\+b\)\(cx\^(\d+)\+d\)/);
  if (!identity) return null;
  const [leading, high, middle, power, constant, leftPower, rightPower] = identity.slice(1).map(Number);
  if (![leading, high, middle, power, constant, leftPower, rightPower].every(Number.isSafeInteger) ||
      high !== 2 * power || leftPower !== power || rightPower !== power || power < 1 ||
      leading < 1 || middle < 1 || constant < 1 || leading * constant > 10000 ||
      leading > 200 || constant > 200 || middle > 10000) return null;
  let answer = Infinity;
  // L=kac and C=kbd, so a|L and b|C. Conversely, if these divisions and
  // M=ad+bc hold, c=L/a, d=C/b and k=1 give an explicit integer factorization.
  // All products are safely below 2^53 under the bounds above.
  for (let a = 1; a <= leading; a++) for (let b = 1; b <= constant; b++) {
    if (leading % a === 0 && constant % b === 0 &&
        a * (constant / b) + b * (leading / a) === middle) answer = Math.min(answer, a * b);
  }
  if (!Number.isFinite(answer)) return null;
  const rows = [`f(t)=${leading}t^2+${middle}t+${constant}`, `a_{1}=[1...${leading}]`, `b_{1}=[1...${constant}]`,
    "p_{1}=[ab\\operatorname{for}a=a_{1},b=b_{1}]", "r_{1}=[f(-b/a)\\operatorname{for}a=a_{1},b=b_{1}]", "\\min(p_{1}[\\abs(r_{1})<10^{-8}])"];
  const plan = candidate("shared-zero", rows, answer, "The minimum ab among integer factors whose zero is shared by the polynomial");
  // Replacing the repeated power and obtaining the factor's zero are two
  // preparation steps. The shared-zero/minimal-integer-factor fact is also
  // required; an automated list does not make this reasoning disappear.
  plan.cost = cost(2, 1);
  // Keep independently proposed fits for normal validation. A bounded exact
  // certificate may complete one; rejecting an entire technique loses it.
  return { candidate: plan, structure: "Treat the repeated power as one variable and test integer binomial factors by their shared zero.", explanation: {
    why: `Treat the repeated power x^${power} as a single placeholder t. A binomial at+b is a factor only when its zero, t=-b/a, is also a zero of f. Desmos tests every positive integer a up to ${leading} and b up to ${constant}, keeps the pairs with that shared zero, and chooses the least ab. These bounds cover every factor because a divides the leading coefficient and b divides the constant term. The smallest pair is the primitive integer factor, so the remaining factor also has integer coefficients.`,
    handMath: `Call the repeated power t to keep the input shorter. To make at+b=0, subtract b from both sides to get at=-b, then divide both sides by a to get t=-b/a. Desmos tests these inputs for you; t may be negative because this tests the rewritten polynomial, not a real value of the original x^${power}.`,
    readAnswer: `Read row 6: ${answer} is the least ab among the integer factor pairs. The filter checks every pair in the stated bounds rather than accepting one arbitrary regression fit.`, steps: [],
    purposes: [`Use t in place of the repeated power x^${power}, keeping the printed numbers unchanged. This gives Desmos a shorter function to test.`, `List possible whole-number values of a from 1 through ${leading}. Since the positive whole numbers k, a, and c multiply to ${leading}, a cannot be larger than ${leading}.`, `List possible whole-number values of b from 1 through ${constant}. Since the positive whole numbers k, b, and d multiply to ${constant}, b cannot be larger than ${constant}.`, "The word for pairs each a with every b and multiplies them. This makes a list of possible ab answers, in the same order as the tests in the next row.", "Try -b/a in f for each matching pair. That input makes the bracket at+b equal 0; if f is also 0, the bracket can be a factor of f.", "Keep only the products whose matching test is almost 0. The tiny allowance avoids rejecting a match because of calculator rounding, and min picks the smallest product that passes."],
  } };
}

// This wording must match the whole question. A restricted domain or a
// negated intersection claim can have a different answer from tangency.
const INTERSECTION_TANGENCY = /^(?:Inthexy-plane,)?(?:the)?liney=([+-]?\d*)x([+-])kand(?:the)?parabolay=(\d*)x\^2(?:([+-]\d*)x)?([+-]\d+)?intersectatexactlyonepoint(?:,wherekisaconstant)?\.(?:Whatis(?:the)?valueofk|Find(?:thevalueof)?k)\?$/i;
const unitCoefficient = (text: string) => text === "" || text === "+" ? 1 : text === "-" ? -1 : Number(text);

function tangentVertex(question: string): NativePlan | null {
  const text = compact(question);
  const intersection = text.match(INTERSECTION_TANGENCY);
  let slope: number, a: number, b: number, c: number, kSign: string;
  if (intersection) {
    // Prose is case-insensitive, mathematical identifiers are not. Decline a
    // differently cased coordinate/parameter rather than silently merging it.
    if (/[XYK]/.test(text)) return null;
    slope = unitCoefficient(intersection[1]);
    kSign = intersection[2];
    a = unitCoefficient(intersection[3]);
    b = intersection[4] === undefined ? 0 : unitCoefficient(intersection[4]);
    c = intersection[5] === undefined ? 0 : Number(intersection[5]);
  } else {
    // Preserve the earlier equation-system wording. Intersection questions
    // must use the complete grammar above, never this substring fallback.
    if (/intersect/i.test(question) || !/exactly\s+one\s+real\s+solution/i.test(question) || !/value\s+of\s+k/i.test(question)) return null;
    const line = text.match(/y=(-?\d+)x([+-])k/), quad = text.match(/y=(\d+)x\^2([+-]\d+)x([+-]\d+)/);
    if (!line || !quad) return null;
    [slope, a, b, c] = [line[1], quad[1], quad[2], quad[3]].map(Number);
    kSign = line[2];
  }
  // Keep the exact integer arithmetic and terminating readouts within the
  // existing 12-digit display precision. Larger coefficients and downward
  // parabolas keep their ordinary solver path.
  if (a <= 0 || ![slope, a, b, c].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 1_000)) return null;
  const vx = -(b - slope) / (2 * a), vy = c - (b - slope) ** 2 / (4 * a), answer = kSign === "-" ? -vy : vy;
  const plan = candidate("vertex-of-difference", [`y=(${a}x^2${term(b)}x${term(c)})-(${slope})x`], answer, "Read the vertex height of the difference and account for the line's sign on k");
  // Preserve an exact rational answer when the displayed vertex is rounded.
  let numerator = ((b-slope)**2-4*a*c) * (kSign === "-" ? 1 : -1), denominator = 4*a;
  let g = Math.abs(numerator), d = denominator;
  while (d) [g,d] = [d,g%d];
  numerator /= g; denominator /= g;
  let finiteDecimal = denominator;
  while (finiteDecimal % 2 === 0) finiteDecimal /= 2;
  while (finiteDecimal % 5 === 0) finiteDecimal /= 5;
  if (finiteDecimal !== 1) plan.answer = `${numerator}/${denominator}`;
  plan.result = { ...plan.result, type: "vertex", value: null, answerFrom: "reasoning" };
  plan.graphBounds = { left: vx - 4, right: vx + 4, bottom: vy - 2, top: Math.max(2, vy + 6) };
  // Reading the sign of a vertical shift is not an algebra derivation. Its
  // small sign change is still explicitly named in the handMath explanation.
  plan.cost = cost();
  return { candidate: plan, structure: "Exactly one line–parabola intersection: click the vertex of their vertical difference.", explanation: {
    why: "Graph the parabola minus the slope part of the line, using both expressions as printed. This difference is the vertical gap before the constant k shifts the line. Exactly one intersection happens when that gap just touches zero at its vertex. Clicking the vertex reveals the required vertical shift.",
    handMath: `Concepts: subtract the line's x term to describe the vertical gap; one intersection means the line touches the parabola at the gap's lowest point. Manual algebra: None. Manual calculations: ${kSign === "-" ? "the height you click equals -k; multiply both sides by -1 to get k." : "None."} Desmos: subtracts the expressions and locates the lowest point.`,
    readAnswer: `Click the lowest point, called the vertex, of the graph on row 1 and read its y-coordinate, about ${numberText(vy)}. ${kSign === "-" ? "That height is -k, so multiply it by -1" : "That height is k, so use it directly"} to obtain k≈${numberText(answer)}. ${plan.answer.includes("/") ? `SolvePlot's exact check gives ${plan.answer}; the clicked decimal is an approximation. ` : ""}At this shift the original line touches the parabola once, which is the condition the question asks for.`, steps: [],
    purposes: [`The first parentheses contain the question's parabola; (${slope})x is the x term from its line, with k left out. Desmos subtracts that line term to graph the vertical gap before the constant shift. The graph's lowest height is the ${kSign === "-" ? "-k" : "k"} that makes the line touch the parabola exactly once. Click this lowest point and read its y-coordinate next.`],
  } };
}

function universalNoSolution(question: string): NativePlan | null {
  const text = compact(question);
  if (!/no\s+real\s+solution\s+for\s+every\s+value\s+of\s+b\s+other\s+than/i.test(question) || !/value\s+of\s+a/i.test(question)) return null;
  const equation = text.match(/(\d+)x\^2\+(\d+)\(ax\^2-b\)=(\d+)x\^2-(\d+)/);
  const exception = question.match(/other\s+than\s+\$?(\d+(?:\.\d+)?)/i);
  if (!equation || !exception) return null;
  const [p, q, r, s] = equation.slice(1).map(Number), exceptionalB = Number(exception[1]);
  if (q <= 0 || q * exceptionalB !== s) return null;
  const answer = (r - p) / q;
  const plan = candidate("bracket-regression", [`[${p}+${q}a,-${q}t]\\sim[${r},-${s}]`, "a", "b=0", `y=${p}x^2+${q}(ax^2-b)`, `y=${r}x^2-${s}`], answer, "The fitted a matches curvature; only the stated exceptional b makes the curves overlap");
  plan.rows[2].slider = { min: exceptionalB - 5, max: exceptionalB + 5, step: 0.1 };
  plan.result.row = 2; plan.result.relatedRows = [4, 5];
  plan.conditionType = "no-solution"; plan.distinguishes = "constant-ratio-checked"; plan.cost = cost(1);
  plan.graphBounds = { left: -2, right: 2, bottom: -s - 10, top: r * 4 + 10 };
  return { candidate: plan, discard: ["slider-condition"], structure: "Match the two parabolas' curvature; all other vertical shifts are disjoint, with exactly one overlap exception.", explanation: {
    why: "Changing b moves the left parabola up or down. To avoid meeting for every shift except one, both parabolas must have the same curvature, meaning the same bend; otherwise some other shifts would also make them cross. Match the numbers multiplying x squared and the constant parts, then let Desmos find a and the one b value that makes the curves overlap. The slider illustrates how changing b separates curves with the same bend.",
    handMath: `Concepts: curves with the same bend differ only by a vertical shift. Manual algebra: multiply ${q} into its bracket, then combine x-squared terms to get (${p}+${q}a)x^2-${q}b; call the overlap value of b by t. Manual calculations: None. Desmos: fits a and t, then draws both original sides while you change the b slider.`,
    readAnswer: `Read row 2: a=${numberText(answer)} is the requested value, while t=${exceptionalB} under row 1 gives the stated exception. Drag b in row 3 to ${exceptionalB} and then away from it to see the curves overlap and separate. With equal x-squared parts, their height difference is constant, so they cannot meet unless those heights match. This explains the condition for every real b, beyond the slider settings you try.`, steps: [],
    purposes: [
      `Multiplying ${q} into the given bracket and combining x-squared terms produces ${p}+${q}a and -${q}b; the right side supplies ${r} and -${s}. Use t for the overlap value of b so b can remain a separate slider. The two lists put matching parts in the same order, and ~ asks Desmos to adjust a and t until both pairs agree. Read those fitted values under this row, then enter row 2 to display a alone.`,
      "The letter a is the fitted value from row 1 and the same unknown the question asks for. Desmos displays it alone so you can read the answer easily. Next enter the slider and both graphs to see how the stated exception works.",
      "The letter b keeps its meaning from the question; 0 is only a starting setting for this slider. Desmos uses that setting in the left graph while leaving the fitted a unchanged. After entering rows 4 and 5, drag b to the t value shown under row 1 and then away from it to compare the graphs.",
      "This is the original left side from the question, now drawn as a graph using the fitted a and current b slider setting. Desmos plots it so you can see where its height agrees with the original right side. Enter row 5 next to add that comparison curve.",
      `This graphs the original right side from the question; it stays fixed because it contains no b. Compare it with row 4 while moving the slider: at b=${exceptionalB} the curves overlap. At other settings they have the same bend but different heights, so they cannot meet. Read the fitted a on row 2 for the requested answer.`,
    ],
  } };
}

function vertexCoefficientSum(question: string): NativePlan | null {
  const plain = question.replace(/\$/g, "");
  if (!/parabola/i.test(plain) || !/intersects\s+the\s+x-axis\s+at\s+two\s+points/i.test(plain) ||
      !/smallest\s+possible\s+integer\s+value\s+of\s+a\s*\+\s*b\s*\+\s*c/i.test(plain) || !compact(question).includes("y=ax^2+bx+c")) return null;
  const vertex = plain.match(/vertex\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/i);
  if (!vertex) return null;
  const h = Number(vertex[1]), v = Number(vertex[2]);
  if (v >= 0 || h === 1) return null;
  const answer = Math.floor(v) + 1;
  const plan = candidate("strategic-value-test", [`y=x(1-(${h}))^2${term(v)}\\{x>0\\}`, `\\floor(${v})+1`], answer, "The least integer above the open lower endpoint of the f(1) range");
  plan.cost = cost(1, 1);
  plan.graphBounds = { left: -1, right: 3, bottom: v - 2, top: v + 10 };
  return { candidate: plan, structure: "a+b+c is the function value at 1; graph its entire range using the vertex and positive opening.", explanation: {
    why: `Putting 1 into ax^2+bx+c gives a+b+c without expanding anything. The vertex form is a(x-(${h}))^2${term(v)}. Because its vertex is below the x-axis and it crosses twice, it opens upward, so a is positive. Row 1 graphs the value at 1 for every positive a, using horizontal x as the a parameter. The open lower endpoint is ${v}, so the least possible integer is the next integer above it.`,
    handMath: `Concepts: the lowest point gives the form a(x-h)^2+v; two crossings above it require a>0. Manual algebra: put the original input 1 into this form and into ax^2+bx+c, giving a+b+c=a(1-(${h}))^2${term(v)}. Manual calculations: None. Desmos: graphs that sum for every positive a and finds the next integer above ${v}.`,
    readAnswer: `Look at row 1: its heights represent every possible a+b+c value strictly above ${v}, with the boundary excluded because a=0 removes the squared term. Read ${answer} beside row 2, which calculates the first integer above that boundary. Because the given vertex's x-coordinate ${h} differs from 1, the graph covers every height above the boundary, so ${answer} is attainable and is the smallest allowed integer.`, steps: [],
    purposes: [
      `The question's lowest point (${h},${v}) gives the form a(x-(${h}))^2${term(v)}; putting the original input 1 into it gives a+b+c. Here horizontal x stands for a, so Desmos graphs that sum as a changes, using the given ${h} and ${v}. The restriction {x>0} keeps the positive a values required for two crossings above the lowest point. Look at the graph's lower boundary, then use row 2 to find the first integer above it.`,
      `The number ${v} is the lower boundary from the given lowest point, and floor means round down to an integer. Desmos adds 1 to get the first integer strictly above ${v}, because the boundary itself is excluded. Read the number beside this row as the smallest possible integer a+b+c.`,
    ],
  } };
}

function pyramidHeight(question: string): NativePlan | null {
  if (!/square\s+right\s+pyramid/i.test(question) || !/height\s+of\s+the\s+pyramid/i.test(question)) return null;
  const plain = question.replace(/\$/g, ""), area = plain.match(/surface\s+area\s+of\s+(\d+(?:\.\d+)?)/i), slant = plain.match(/slant\s+height\s+of\s+(\d+(?:\.\d+)?)/i);
  if (!area || !slant) return null;
  const total = Number(area[1]), length = Number(slant[1]), side = Math.sqrt(length ** 2 + total) - length;
  if (length <= 0 || total <= 0 || side >= 2 * length) return null;
  const answer = Math.sqrt(length ** 2 - (side / 2) ** 2);
  const plan = candidate("story-system", [`x^2+4(x(${length})/2)=${total}\\{x>0\\}`, `(x/2)^2+y^2=${length}^2\\{y>0\\}`], answer, "The positive intersection's y-coordinate is the pyramid's vertical height");
  plan.result = { ...plan.result, type: "intersection", row: 1, relatedRows: [2], value: null, answerFrom: "reasoning" };
  plan.graphBounds = { left: -1, right: Math.max(2 * length, side * 1.3), bottom: -1, top: length * 1.3 };
  plan.cost = cost(1, 2);
  return { candidate: plan, alternativeCostFloor: { derivationSteps: 1, oneOffFacts: 2 }, structure: "Graph the surface-area condition and the slant-height triangle together; the intersection gives both dimensions.", explanation: {
    why: `Let horizontal x be the square's side length and vertical y be the pyramid's height. The base is a square and the four side faces are triangles with slant height ${length}; row 1 copies their total area. A cross-section through the apex and the middle of a base edge forms a right triangle with legs x/2 and y and hypotenuse ${length}; row 2 copies that relationship. Their positive intersection satisfies both given conditions, so its y-coordinate is the requested height.`,
    handMath: "The square base has area x times x, and each side triangle has area (base times slant height)/2. A slice through the top and the middle of a base edge makes a right triangle: its two shorter sides are x/2 and the vertical height y. Their squares add to the square of the slant height, giving Desmos the second equation.",
    readAnswer: `Click the positive intersection of rows 1 and 2. Read the y-coordinate ${numberText(answer)} for the pyramid's vertical height; the x-coordinate is the base side length.`, steps: [],
    purposes: [`Add the square base's area to the areas of all four side triangles, using the given slant height ${length}. Setting that sum to ${total} makes Desmos show the base side length x that fits the total area; {x>0} keeps the length positive.`, `Use x/2 for half a base side and y for the vertical height. Their squares add to ${length} squared because they are the shorter sides of a right triangle. The crossing with the first graph gives a height that fits both equations; {y>0} keeps only a positive height.`],
  } };
}

function circleRadius(question: string): NativePlan | null {
  const plain = question.replace(/\$/g, "");
  if (!/graph[^.]{0,100}\bcircle\b/i.test(plain) || !/radius[^.]{0,100}\bnp\b/i.test(plain) ||
      !/n\s+and\s+p\s+are\s+positive\s+constants/i.test(plain) || !/value\s+of\s+n/i.test(plain)) return null;
  const equation = compact(question).match(/(\d+)x\^2-(\d+)px\+(\d+)y\^2-(\d+)py=(\d+)p\^2/);
  if (!equation) return null;
  const [a, bx, ay, by, c] = equation.slice(1).map(Number);
  if (a <= 0 || a !== ay || ![a, bx, by, c].every(Number.isSafeInteger)) return null;
  const answer = Math.sqrt(c/a+(bx/(2*a))**2+(by/(2*a))**2);
  const plan = candidate("expanded-circle", ["p=1", `[-${bx}p,-${by}p,-${c}p^2]\\sim[-2(${a})h,-2(${a})k,${a}(h^2+k^2-r^2)]`, "\\abs(r)/p"], answer, "The fitted radius divided by the positive scale p gives n");
  plan.cost = cost(1, 1);
  return { candidate: plan, alternativeCostFloor: { derivationSteps: 1, oneOffFacts: 1 }, structure: "A scaled expanded circle: fit its center and radius directly from the printed coefficients.", explanation: {
    why: "The same number multiplies x squared and y squared, so this equation can be compared with the usual circle formula. Use h and k for the center and abs(r) for the radius, then let Desmos match the formula's parts to the given equation. Setting p to the allowed value 1 makes the setup simpler without changing radius divided by p. That ratio is n because the question writes the radius as np.",
    handMath: `Concepts: (x-h)^2+(y-k)^2=r^2 describes a circle centered at (h,k), with radius abs(r); positive p scales all lengths. Manual algebra: expand this form, multiply by ${a}, and subtract ${c}p^2 from both sides of the given equation to match x, y, and constant parts. Manual calculations: None. Desmos: fits h, k, and r, then divides the positive radius by p.`,
    readAnswer: `Read row 3: ${numberText(answer)} is abs(r)/p, the requested positive multiplier n. The sign of the fitted r is immaterial because a radius is positive.`, steps: [],
    purposes: [
      "The question says p is positive, so 1 is an allowed convenient choice. Scaling p scales the circle's radius by the same amount, so radius divided by p still gives the same n. Desmos stores this p for the fit in row 2; enter that row next.",
      `Subtracting ${c}p^2 from both given sides leaves 0, so the x, y, and constant parts are -${bx}p, -${by}p, and -${c}p^2. In the circle form, h and k locate the center and abs(r) is the radius; expanding each squared bracket gives the -2 terms, while h^2+k^2-r^2 is the constant part. Multiplying by the given squared-term coefficient ${a} produces the right-hand list. The ~ asks Desmos to adjust h, k, and r to match those three parts; read the fitted r under this row, then use row 3.`,
      "The r value comes from the fit in row 2, and abs takes its positive size because a radius cannot be negative. The question says radius=np, so dividing by the positive p from row 1 leaves n. Desmos performs both operations; read n beside this row.",
    ],
  } };
}

/** Complete structure matches only. Unrecognized questions retain normal model solving. */
export function desmosNativePlan(question: string, choices?: readonly AnswerChoice[] | null): NativePlan | null {
  question = unwrapMathDelimiters(question);
  const parallel = parallelLinesPlan(question);
  if (parallel) return parallel;
  return integerMiddleMaximumPlan(question) ?? directEquationPlan(question) ?? conditionBoundaryPlan(question) ?? rootProductPlan(question) ?? proposedSolutionsPlan(question, choices) ?? affineInvariantPlan(question) ?? quadraticRootFormPlan(question) ?? integerQuadraticRootMinimum(question) ?? integerQuadraticRootChoices(question, choices) ?? twoFactorFormsPlan(question) ?? radicalRoots(question) ?? minimumFactorProduct(question) ?? tangentVertex(question) ?? universalNoSolution(question) ?? vertexCoefficientSum(question) ?? pyramidHeight(question) ?? circleRadius(question) ?? linearSystemPlan(question) ?? relativePositionPlan(question);
}

export function repairDesmosNativePlans(response: CandidatesResponse): CandidatesResponse {
  response = repairTwoFactorForms(response);
  if (response.status !== "solved") return response;
  const plan = desmosNativePlan(response.question, response.choices);
  if (!plan || (response.choices?.length && !plan.supportsChoices)) return response;
  if (response.choices?.length && !plan.choiceMapped) {
    const matches = response.choices.filter(choice => parseNumber(choice.text) === parseNumber(plan.candidate.answer));
    if (matches.length !== 1) return response;
    plan.candidate.result.choiceLabel = matches[0].label;
    plan.alternatives?.forEach(item => { item.candidate.result.choiceLabel = matches[0].label; });
  }
  const expected = parseNumber(plan.candidate.answer)!;
  const alternatives = response.candidates.filter(other => {
    if (plan.alternatives?.some(item => item.candidate.techniqueId === other.techniqueId)) return false;
    if (plan.choiceMapped) {
      // Preserve calculator alternatives for the proved statement set, then
      // let the ordinary validation and effort comparator assess their rows.
      return other.techniqueId !== plan.candidate.techniqueId &&
        other.result.choiceLabel === plan.candidate.result.choiceLabel;
    }
    if (plan.discardCalculatorAlternatives && other.rows.length > 0) return false;
    if (plan.preserveInvariantAlternatives && other.rows.length > 0 &&
        !isOriginalInvariantGraph(response.question, other) &&
        !constrainedRewriteBurden(response.question, other.rows)) return false;
    const answer = parseNumber(other.answer) ?? response.choices?.filter(choice => choice.label === other.result.choiceLabel).map(choice => parseNumber(choice.text))[0] ?? null;
    // A rounded slider position that draws two crossings (or none) cannot
    // substantiate an exact tangency answer. Keep genuine exact alternatives.
    if (plan.candidate.techniqueId === "vertex-of-difference" && other.techniqueId === "slider-condition" &&
        (!other.answerState || Math.abs(other.answerState.value - expected) > 1e-7 * Math.max(1, Math.abs(expected)))) return false;
    return other.techniqueId !== plan.candidate.techniqueId && !plan.discard?.includes(other.techniqueId) && answer !== null && Math.abs(answer - expected) < 1e-8 * Math.max(1, Math.abs(expected));
  }).map(other => {
    const floor = plan.alternativeCostFloor;
    if (!floor || !other.rows.length || (floor.insideQuadraticOnly && !other.rows.some(row => /[a-z]\(x\)=x\^\{?2\}?\+bx\+c/.test(row.latex.replace(/\s+/g, ""))))) return other;
    const readout = other.result.row ? other.rows[other.result.row - 1]?.latex ?? "" : "";
    const reducedCoefficient = floor.coefficientReadoutName &&
      new RegExp(`^\\s*[-+]?\\d+(?:\\.\\d+)?\\s*\\*?\\s*${floor.coefficientReadoutName}\\s*$`).test(readout);
    // The same geometry/inside-function recognition applies to all methods.
    // A model reporting zero must not hide those steps just to win selection.
    // A reduced coefficient times a also hides expanding the factored form
    // to eliminate b; a direct function/derivative readout performs that work.
    return { ...other, cost: { ...other.cost, derivationSteps: Math.max(other.cost.derivationSteps, floor.derivationSteps + (reducedCoefficient ? 1 : 0)), oneOffFacts: Math.max(other.cost.oneOffFacts, floor.oneOffFacts) } };
  });
  return { ...response, structure: plan.structure, candidates: [plan.candidate, ...(plan.alternatives ?? []).map(item=>item.candidate), ...alternatives].slice(0, 6), preferredTechniqueId: plan.candidate.techniqueId };
}

/** Fix existing recognized entries too, without a global cache reset or paid regeneration. */
export function repairCachedDesmosNativePlans(entry: CacheEntry): CacheEntry {
  entry = repairCachedTwoFactorForms(entry);
  const recognized = desmosNativePlan(entry.question, entry.choices);
  if (!recognized || (entry.choices?.length && !recognized.supportsChoices) || (entry.retryOf !== null && !recognized.repairRetriedEntries)) return entry;
  if (!recognized.choiceMapped && entry.choices?.length && entry.choices.filter(choice => parseNumber(choice.text) === parseNumber(recognized.candidate.answer)).length !== 1) return entry;
  const selection = selectMethods(repairDesmosNativePlans({
    status: "solved", question: entry.question, choices: entry.choices, structure: entry.structure ?? "", clarification: null,
    library: { matched: [], skipped: [] }, preferredTechniqueId: null,
    candidates: entry.methods.filter(method => !method.rejected).map(method => ({
      techniqueId: method.techniqueId, strategy: null, rung: method.rung, rows: method.rows.map(row => ({ ...row, copiesRow: null })),
      answer: method.answer, result: method.result, answerState: method.answerState, parameters: method.parameters,
      conditionType: method.conditionType, distinguishes: method.distinguishes, graphBounds: method.graphBounds, cost: method.cost,
      studentWork: method.studentWork ?? null,
      completion: method.completion ?? null,
    })),
  }));
  const plan = desmosNativePlan(entry.question, entry.choices)!;
  // Changed rows need a new verdict key: an old browser error or clean report
  // must not silently apply to a repaired calculator batch under the same name.
  const ids = new Map([plan, ...(plan.alternatives ?? [])].map(({candidate})=>[candidate.techniqueId, `${candidate.techniqueId}-native-${createHash("sha256").update(JSON.stringify(candidate.rows)).digest("hex").slice(0,8)}`]));
  const methods = selection.methods.map(method => ids.has(method.techniqueId) && !method.rejected ? { ...method, id:ids.get(method.techniqueId)! } : method);
  const winnerId = ids.get(selection.winnerId as Candidate["techniqueId"]) ?? selection.winnerId;
  return { ...entry, structure: selection.structure, methods, winnerId, modelPreference: selection.modelPreference };
}

/** Correct known obsolete saved methods on read, retaining the user's
 * other saved methods and ownership checks. No database rewrite or model call. */
export function repairSavedNativeSolution(solution: Solution): Solution {
  if (solution.status !== "solved") return solution;
  const plan = desmosNativePlan(solution.question, solution.choices);
  if (!plan || (solution.choices?.length && !plan.supportsChoices)) return solution;
  if (!plan.choiceMapped && solution.choices?.length && solution.choices.filter(choice => parseNumber(choice.text) === parseNumber(plan.candidate.answer)).length !== 1) return solution;
  const badFactorFit = twoFactorFormsPlan(solution.question) && (solution.expressions.some(row => /~|\\sim/.test(row.latex)) || parseNumber(solution.answer) !== parseNumber(plan.candidate.answer));
  const badNoSolutionSlider = plan.discard?.includes("slider-condition") && solution.answerState?.param === "a";
  const oldRootFit = plan.supportsChoices && solution.expressions.some(row => /~|\\sim/.test(row.latex)) && solution.expressions.some(row => /^a\s*=\s*16$/.test(row.latex));
  const incompleteInvariant = (Boolean(plan.preserveInvariantAlternatives && !isOriginalInvariantGraph(solution.question, {rows:solution.expressions,answerState:solution.answerState,result:solution.result && "type" in solution.result ? solution.result : {type:"numeric",row:null,relatedRows:[]}})) || plan.refreshSaved || (plan.discardCalculatorAlternatives && solution.expressions.length > 0)) &&
    JSON.stringify(solution.expressions.map(row => row.latex)) !== JSON.stringify(plan.candidate.rows.map(row => row.latex));
  if (!badFactorFit && !badNoSolutionSlider && !oldRootFit && !incompleteInvariant) return solution;
  const selected = selectMethods(repairDesmosNativePlans({ status: "solved", question: solution.question, choices: solution.choices, structure: plan.structure, clarification: null, library: { matched: [], skipped: [] }, candidates: [plan.candidate], preferredTechniqueId: null }));
  const method = selected.methods.find(method => method.id === selected.winnerId)!;
  const authored = [plan, ...(plan.alternatives ?? [])].find(item=>item.candidate.techniqueId===method.techniqueId) ?? plan;
  return presentMethod({ version: 1, cacheKey: "saved-native-repair", promptConfigVersion: "", question: solution.question, choices: solution.choices, structure: plan.structure, methods: selected.methods, winnerId: method.id, modelPreference: null, retryOf: null, createdAt: "" }, method, authored.explanation);
}
