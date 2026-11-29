import { tableText } from "./desmos-data-table";
import { constructedRootFactors, rootProductQuotientRows } from "./root-construction-burden";
import {
  AnswerConsistencyError,
  deriveConsistentSolution,
  formatChoice,
  isApproximationQuestion,
  isWholeNumberQuestion,
  ProseLatexError,
  sanitizeSolutionProse,
} from "./answer-consistency";
import { repairGraphGuidance } from "./graph-guidance";
import { methodApproach } from "./method-scoring";
import type { CacheEntry, Explanation } from "./solve-cache";
import type { Solution, SolutionMethod } from "./solver-schema";
import type { Method } from "./strategy-selection";
import { unknownGeometryLabels } from "./geometry-grounding";

export class ExplanationError extends Error {
  constructor(message: string, readonly stage = "explanation") {
    super(message);
    this.name = "ExplanationError";
  }
}

/** The legacy method field the UI and history still label. */
export function solutionMethodFor(method: Method): SolutionMethod {
  if (method.rows.length > 0) return "desmos";
  if (method.techniqueId === "translate-the-words") return "shortcut";
  if (method.techniqueId === "plug-in-choices") return "plug_in_answers";
  if (method.techniqueId === "direct-arithmetic") return "mental_math";
  return "algebra";
}

/**
 * A calculator method that still asks for hand work names it: the student
 * should always know exactly which part is math and which part is Desmos. A
 * paper method's written steps already are the math.
 */
export function needsHandMath(method: Pick<Method, "rows" | "cost">): boolean {
  return method.rows.length > 0 && (method.cost.derivationSteps > 0 || method.cost.oneOffFacts > 0);
}

/**
 * Flag non-given decimals after graph rows for provenance checks. They might
 * be clicked coordinates, calculations, or guesses; a graph does not establish
 * their source. The historical export name is retained for existing callers.
 */
export function clickedValues(question: string, rows: readonly { latex: string }[]): { row: number; value: string }[] {
  const stated = new Set((question.replace(/[\u2212\u2013]/g, "-").match(/\d+(?:\.\d+)?/g) ?? []).map((value) => Number(value)));
  const graphs = (latex: string) => /[xy]/.test(latex.replace(/_\{[^{}]*\}/g, "")) && !/\\sim(?![A-Za-z])|~|\[/.test(latex);
  const found: { row: number; value: string }[] = [];
  rows.forEach((row, index) => {
    if (!rows.slice(0, index).some((earlier) => graphs(earlier.latex))) return;
    for (const value of row.latex.match(/\d+\.\d+/g) ?? []) {
      if (!stated.has(Number(value))) found.push({ row: index + 1, value });
    }
  });
  return found;
}

/** The hand-math line as shown: null when it is empty or only says there is none. */
function handMathLine(text: string | null | undefined): string | null {
  const line = text?.trim() ?? "";
  return !line || /^(?:none|nothing|n\/a|null|no hand (?:math|steps?))\.?$/i.test(line) ? null : line;
}

export function explanationInput(entry: CacheEntry, method: Method): string {
  const choices = entry.choices?.length
    ? entry.choices.map(formatChoice).join("; ")
    : "none (student-produced response)";
  const rows = method.rows.length
    ? method.rows
        .map((row, index) => {
          const slider = row.slider ? `   [slider: min ${row.slider.min}, max ${row.slider.max}, step ${row.slider.step}]` : "";
          return `${index + 1}. ${row.table ? `Native Desmos table (not an expression):\n${tableText(row.table)}\nUse + → Table; enter each coordinate in its column. The x/y subscripts name the data columns.` : row.latex}${slider}`;
        })
        .join("\n")
    : "(none: this is a paper technique)";
  const result = method.result;
  const readout = [
    `type ${result.type}`,
    result.row !== null ? `line ${result.row}` : null,
    result.relatedRows.length ? `with line${result.relatedRows.length > 1 ? "s" : ""} ${result.relatedRows.join(", ")}` : null,
    result.listIndex !== null ? `entry ${result.listIndex}` : null,
    result.value !== null ? `value ${result.value}` : null,
    `shows ${result.detail}`,
  ]
    .filter(Boolean)
    .join(", ");
  const lines = [
    `Question: ${entry.question}`,
    `Answer choices: ${choices}`,
    entry.structure ? `Structure the student should recognize: ${entry.structure}` : null,
    `Technique: ${method.name}`,
    `Answer: ${method.answer}`,
    `Expected readout (candidate claim, NOT an observed engine result): ${readout}`,
    "Evidence boundary: these rows passed server checks; no live calculator evaluation is supplied to this explanation call. Describe the intended operation, not a test you performed. A numeric readout alone does not prove geometry, uniqueness, a domain condition, or a universal identity. Separate stated givens, justified deductions, and calculator operations. Do not add a point, angle marking, circle, or perpendicular relationship that the question does not supply or the method does not justify.",
    `Calculator rows:\n${rows}`,
    method.studentWork ? `Candidate-reported student prerequisites (not independent proof; explain only those actually required by these rows): ${JSON.stringify(method.studentWork)}` : null,
    method.completion ? `Candidate completion claim (NOT observed calculator evidence): ${JSON.stringify(method.completion)}` : null,
    method.verifiedCompletion ? `Verified internally, independently of the calculator: ${method.verifiedCompletion}` : "No independent exact-check certificate is supplied. Candidate completion claims are NOT evidence that SolvePlot performed an exact check. Do not claim an internal check confirmed the answer, uniqueness, or identity; explain the supported mathematical reason instead.",
    method.rows.some(row => row.table) && method.verifiedCompletion ? "For this graph-to-table workflow, the first graph's purpose MUST tell the student to click/tap BOTH axis intercepts (where the line crosses each axis) to inspect their coordinates. The table uses the corresponding exact fractions checked by SolvePlot, since a clicked label can be rounded. Include those graph clicks, copying paired coordinates, entering ~, and reading the named parameter in Student actions; do not skip the discovery step by only saying enter the supplied points." : null,
    "Complete the output-to-answer bridge, including work AFTER the final row. Explain a transformed graph's placeholder and how its features relate to the original question. If an exact internal check establishes feasibility or optimality, attribute that check to SolvePlot; do not call it student algebra or claim the graph/fit proves it. For a minimum, state both why the answer is attainable and why smaller allowed values fail. Keep each row purpose concise and identify source, operation, purpose, and next readout together.",
    "Use very simple language. Each calculator purpose and readAnswer is one paragraph of 2–4 useful sentences explaining source or meaning, purpose, actual Desmos operation, and the exact next action; combine these naturally, with no separate what/why headings or filler. Explain every nonobvious number, letter, sign, subscript, list, restriction, and operation when first used. Identify givens, earlier named readouts, chosen values and why they are allowed, and constructions or calculations. Refer back for repeated tokens. Written steps also combine action and reason. If the chosen method rearranges an equation, name the operation done to both sides, what cancels, and the equation left over. Do not add algebra the method does not use.",
    "Read Result needs the same care as a row: name exactly where to look or click, what should appear, what it means in the original question, and any remaining operation or condition. Connect the displayed value to the answer and original choice letter. Attribute arithmetic to Desmos only when a row performs it; distinguish the student's interpretation or hand work from an internal SolvePlot check.",
    method.answerState ? `The answer condition occurs at ${method.answerState.param} = ${method.answerState.value}. The visible calculator starts from the slider row, not the answer. Explain how to adjust it and recognize the condition; never claim the slider automatically solved it.` : null,
    "Use the labels Concepts, Manual algebra, Manual calculations, Student actions, and Desmos in Math Required. If this method has a table, explain where EACH column's entries came from, how each row pairs the same point's x/y coordinates, and how to add the table. Explain ~ as asking Desmos to adjust the named unknowns so both columns fit the copied original equation. If the supplied exact certificate establishes a fraction, distinguish that fraction from the calculator's decimal display; never make the student reconstruct a rounded fraction or falsely say the graph displays it exactly.",
    ...clickedValues(entry.question, method.rows).map(({ row, value }) =>
      `Line ${row} types ${value}, a decimal the question does not state. Identify its actual source: a named earlier calculator readout, a justified calculation (disclose it in handMath), or an approximation. An earlier graph alone is NOT evidence that this number was obtained by clicking it. If it is a clicked value, name the feature and retain adequate precision.`),
    method.conditionType ? `The question asks when the system has ${method.conditionType === "no-solution" ? "no solution" : "infinitely many solutions"}; explain how this method tells that case apart from the opposite one.` : null,
    needsHandMath(method)
      ? `The workflow audit counts ${method.cost.derivationSteps} construction or hand step(s) and ${method.cost.oneOffFacts} memorized fact(s). Return handMath naming the actual work and why it is needed, separating concepts, manual algebra, manual calculations, student actions, and Desmos operations. Distinguish choosing or constructing an expression from arithmetic performed by a calculator row. Do not attribute automated fits, graph calculations, or internal SolvePlot checks to the student.`
      : method.rows.length
        ? "Return handMath describing the actual concepts, manual algebra, manual calculations, student actions, and operations delegated to Desmos. Explain restrictions on chosen values and interpretation of graph features when used. Name any expression the student builds from the givens and any shift or choice of convenient values, with the simple idea behind it. Manual work may be None; understanding a root or a fit is still a concept. Never claim No math required."
        : "Return handMath: null; the written steps already are the math.",
    method.rows.length
      ? `Return why, readAnswer, an empty steps list, and exactly ${method.rows.length} purposes: one plain explanation per calculator row, in row order. Trace each new token to the givens, an earlier row, or an explained choice or calculation. For a regression, explain which unknown letters Desmos adjusts and which supplied conditions it makes agree. Name the exact readout or action after each entry; for a setup-only row, identify the later row that uses it. If a fitted letter differs from the question's letter for the same kind of quantity, say why, so one symbol never carries two meanings.`
      : `Return why, readAnswer, 1–4 written steps that reach the answer, and an empty purposes list. ${method.cost.derivationSteps >= 3 ? "Show the intermediate equation or calculation for each nontrivial change; do not compress the work into one 'solve to get the answer' sentence." : "Show any non-obvious calculation instead of skipping to the answer."}`,
  ];
  return lines.filter(Boolean).join("\n");
}

/**
 * Catch only clear explanation omissions. A broad natural-language grader here
 * would reject valid concise teaching and turn hard solves into extra model
 * calls. These checks target known placeholder prose and multi-step paper work
 * compressed into a single unsupported assertion. The ordinary one-retry path
 * receives the exact reason when a model response fails.
 */
const PAPER_ALGEBRA = /quadratic formula|discriminant|completing the square|b\s*\^?\s*2\s*-\s*4\s*ac|matching coefficients|factor theorem/gi;
const CONTRAST = /\b(?:without|instead of|no|never|not|skip|skips|avoid|avoids|rather than|replaces?|in place of)\b[^.;]*$/i;
const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });

function validateStepFormat(text: string, label: string): void {
  if (/\n\s*\n/.test(text) || /(?:^|\n|[.!?]\s+)(?:what (?:it|this (?:line|row)) does|why(?: (?:it|this (?:line|row)) is used)?|purpose)\s*:/i.test(text)) {
    throw new ExplanationError(`${label} must combine what it does and why it helps in one short paragraph, without separate headings or sections.`, "explanation_quality");
  }
  if ([...sentenceSegmenter.segment(text)].filter(({ segment }) => segment.trim()).length > 4) {
    throw new ExplanationError(`${label} is too long. Use 2–4 useful, short sentences explaining the source, action, purpose, and next step together.`, "explanation_quality");
  }
}

/**
 * THE IDEA of a Desmos way that leans on paper algebra ("the quadratic formula
 * gives (16 ± √D)/6, so a is 16") teaches the math way with Desmos attached.
 * Naming it as what the method avoids ("instead of the quadratic formula") is fine.
 */
export function leansOnPaperAlgebra(method: Pick<Method, "techniqueId" | "rows" | "approach">, why: string): string | null {
  if (method.rows.length === 0 || methodApproach(method) === "math") return null;
  for (const match of why.matchAll(PAPER_ALGEBRA)) {
    const before = why.slice(Math.max(0, match.index - 60), match.index);
    if (!CONTRAST.test(before)) return match[0];
  }
  return null;
}

export function validateExplanationQuality(method: Method, explanation: Explanation, requireDisclosure = false): void {
  // Model completion prose must not turn into a claim of independent proof.
  // Apply to fresh prose; existing authored planner explanations have their
  // own proofs and are not generated from the candidate's completion claim.
  const allProse = [explanation.why, explanation.handMath, explanation.readAnswer, ...explanation.purposes, ...explanation.steps].join(" ");
  if (requireDisclosure && !method.verifiedCompletion && /\bSolvePlot(?:['’]s)?\s+(?:(?:exact|internal|independent)\s+(?:check|proof|verification)\s+(?:confirms?|proves?|establishes?|shows?)|(?:has\s+)?(?:(?:exactly|independently)\s+)?(?:checked|verified|confirmed|proved))\b/i.test(allProse)) {
    throw new ExplanationError("No independent exact-check certificate was supplied. Do not claim SolvePlot checked or proved the result; explain the supported mathematical reason instead.", "explanation_grounding");
  }
  // An admission that the submitted rows are broken is method evidence, not
  // prose that should be polished away or replaced by a generic fallback.
  if (method.rows.length && explanation.purposes.some(text =>
    /\b(?:this|the|current|submitted)\s+(?:row|entry|expression|method|plan)\b[^.!?]*\b(?:is (?:incorrect|invalid|wrong)|does not (?:connect|work|represent|implement)|cannot (?:work|solve)|needs? to be (?:replaced|corrected|fixed))\b/i.test(text) ||
    /\b(?:intended|correct) entry\b[^.!?]*\b(?:in place of|instead of|needs)\b/i.test(text))) {
    throw new ExplanationError("The explanation reports that a submitted calculator row is invalid. Repair and validate the method before explaining it.", "method_invalid");
  }
  if (requireDisclosure && method.rows.length && !["Concepts", "Manual algebra", "Manual calculations", "Desmos"].every(label => new RegExp(`${label}:\\s*\\S`, "i").test(explanation.handMath ?? ""))) {
    throw new ExplanationError("Math required must describe this method under Concepts, Manual algebra, Manual calculations, and Desmos. Use None only for manual work the method avoids.", "explanation_quality");
  }
  const why = explanation.why.trim();
  const paper = leansOnPaperAlgebra(method, why);
  if (paper && !needsHandMath(method)) {
    throw new ExplanationError(
      `The idea explains this Desmos way through paper algebra (${paper}). Explain the Desmos trick itself: what the student recognizes, what the graph, regression, slider, or list does, and why that answers the question. Mention ${paper} only as what this method avoids.`,
      "explanation_quality",
    );
  }
  if (needsHandMath(method) && !explanation.handMath?.trim()) {
    throw new ExplanationError(
      `This method asks the student for ${method.cost.derivationSteps} hand step(s) and ${method.cost.oneOffFacts} memorized fact(s) besides typing the rows. handMath must name each one and why it is needed.`,
      "explanation_quality",
    );
  }
  if (/\bno math(?:ematics)? (?:is )?required\b/i.test(explanation.handMath ?? "")) {
    throw new ExplanationError("Disclose the concepts and calculator operations; no manual calculation does not mean no mathematical understanding.", "explanation_quality");
  }
  if (needsHandMath(method) && /manual algebra:\s*none/i.test(explanation.handMath ?? "") && method.cost.derivationSteps > 0) {
    throw new ExplanationError("Manual algebra is marked None but the selected workflow contains derivation steps. Name those steps instead.", "explanation_quality");
  }
  if (/^(?:use|apply|try)\s+(?:desmos|regression|graphing|this (?:method|technique))\s*(?:to solve(?: the problem)?)?[.!]?$/i.test(why)) {
    throw new ExplanationError("The idea only names a tool. Explain why this method answers the question.", "explanation_quality");
  }
  for (const index of constructedRootFactors("roots", method.rows)) {
    const purpose = explanation.purposes[index] ?? "";
    if (!/root|zero|intercept/i.test(purpose) || !/factor|zero|vanish/i.test(purpose) || !/original|given|leading|coefficient/i.test(purpose)) {
      throw new ExplanationError(`Line ${index + 1} uses a factored polynomial. Explain why each root makes its factor zero and how the original leading coefficient fixes the scale.`, "explanation_quality");
    }
  }
  for (const index of rootProductQuotientRows("product of the roots", method.rows)) {
    const purpose = explanation.purposes[index] ?? "";
    if (!/divid|quotient|ratio/i.test(purpose) || !/root|product|constant|isolat|relationship/i.test(purpose)) {
      throw new ExplanationError(`Line ${index + 1} divides a root product to isolate the requested constant. Explain what is divided and how that follows from the stated relationship.`, "explanation_quality");
    }
  }
  for (const [index, purpose] of explanation.purposes.entries()) {
    const text = purpose.trim();
    validateStepFormat(text, `Line ${index + 1}`);
    if (
      /^(?:enter|type|copy|write|plot|graph|evaluate|calculate|read|use|apply|define|show|check|solve)\s+(?:this|the)\s+(?:row|line|equation|expression|function|list|graph|regression)(?:\s+(?:in|with)\s+desmos)?[.!]?$/i.test(text) ||
      /^explains? what line \d+ makes desmos do[.!]?$/i.test(text) ||
      /^(?:apply|run|use) regression[.!]?$/i.test(text)
    ) {
      throw new ExplanationError(`Line ${index + 1} needs the given information it uses, what Desmos does with it, and why that helps.`, "explanation_quality");
    }
  }
  for (const [index, step] of explanation.steps.entries()) validateStepFormat(step.trim(), `Written step ${index + 1}`);
  // Check the requested presentation shape for fresh prose only. Sentence
  // counts and keywords cannot establish teaching quality or mathematical
  // completeness, so the 2–4 target is assessed offline rather than used as
  // a minimum that adds retries for otherwise useful concise explanations.
  if (requireDisclosure && method.rows.length && explanation.readAnswer?.trim()) {
    validateStepFormat(explanation.readAnswer.trim(), "Read Result");
  }
  const prose = [why, ...explanation.purposes, explanation.readAnswer ?? "", ...explanation.steps].join(" ");
  const hasSlider = method.rows.some((row) => row.slider !== null);
  const hasRegression = method.rows.some((row) => /\\sim(?![A-Za-z])|~/.test(row.latex));
  if (
    hasSlider && !hasRegression &&
    (/\b(?:value|parameter|answer)\s+(?:that\s+)?Desmos\s+(?:found|solved|computed|calculated|returned|fit)\b/i.test(prose) ||
      /\bDesmos\s+(?:found|solved|computed|calculated|returned|fit)\s+(?:the\s+)?(?:slider|parameter|answer|least|greatest)\b/i.test(prose))
  ) {
    throw new ExplanationError(
      "A slider does not solve for its own value. Explain what the student changes and observes instead of saying Desmos found the parameter.",
      "explanation_quality",
    );
  }
  const extremum = /\b(?:least|smallest|greatest|largest)\s+(?:(?:possible|allowed)\s+)?integer\b/i.exec(method.result.detail);
  const state = method.answerState;
  const slider = method.rows.find((row) => row.slider && row.latex.replace(/\s+/g, "").startsWith(`${state?.param}=`))?.slider;
  if (extremum && state && slider && Number.isInteger(slider.step)) {
    const lower = /least|smallest/i.test(extremum[0]);
    const adjacent = state.value + (lower ? -slider.step : slider.step);
    const readout = explanation.readAnswer ?? "";
    const param = state.param.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const nearbyValue = new RegExp(`(?:^|[^A-Za-z0-9_])${param}\\s*=\\s*${adjacent}(?![\\d.])`, "i").test(readout);
    const nearbyStep = /\b(?:one|1|single)\s+(?:slider\s+)?(?:step|integer)\s+(?:below|above|lower|higher|smaller|larger)\b|\b(?:previous|next)\s+integer\b/i.test(readout);
    const failure = /\b(?:fails?|violates?|doesn't|does\s+not|no\s+longer|touches|crosses|intersects|below|above)\b/i.test(readout);
    if (adjacent >= slider.min && adjacent <= slider.max && (!(nearbyValue || nearbyStep) || !failure)) {
      throw new ExplanationError(
        `The slider claims the ${lower ? "least" : "greatest"} integer ${state.param}. Show why the adjacent allowed integer fails the condition, so the boundary is justified.`,
        "explanation_quality",
      );
    }
  }
  if (method.rows.length === 0 && method.cost.derivationSteps >= 3 && explanation.steps.length === 1) {
    const equations = explanation.steps[0].match(/=/g)?.length ?? 0;
    if (equations < 2) {
      throw new ExplanationError(
        "This written method has several derivation steps, but only one step with no intermediate equation chain was supplied. Show the steps that lead to the answer.",
        "explanation_quality",
      );
    }
  }
}

/**
 * Narrow, deterministic checks on explanation claims. These reject observed
 * failure patterns; passing them is not a proof of the explanation's meaning.
 */
export function explanationGroundingIssues(question: string, method: { rows: readonly { latex: string }[] }, explanation: Explanation): string[] {
  const prose = [explanation.why, ...explanation.purposes, ...explanation.steps, explanation.readAnswer ?? "", explanation.handMath ?? ""].join(" ");
  const issues: string[] = [];
  const unknown = unknownGeometryLabels(question, method.rows, prose);
  if (unknown.length) issues.push(`The explanation uses geometric point(s) ${unknown.join(", ")} absent from the question and calculator construction. Use the actual named points; do not invent a vertex.`);
  if (/\bDesmos\s+(?:will\s+)?(?:says?|tells? you|reports?|announces?)\s+(?:that\s+|[“"'])*(?:the (?:lines|graphs) (?:are )?)?(?:parallel|no solutions?|infinitely many solutions?)\b/i.test(prose) ||
      /\bDesmos\s+(?:then\s+)?(?:reports?|announces?)\s+when\s+(?:the\s+)?(?:two\s+)?(?:graphed\s+)?(?:lines|graphs)\s+are\s+parallel\b/i.test(prose) ||
      /\bDesmos\s+(?:will\s+)?(?:displays?|shows?)\s+(?:the\s+)?(?:message|text|words|status)\b[^.]*\b(?:parallel|no solution|infinitely many)\b/i.test(prose)) {
    issues.push("Desmos does not display a textual parallel/no-solution status. Explain the observable graph relationship and the mathematical deduction separately.");
  }
  if (/\b(?:verified|tested|confirmed)\s+(?:this |these |the )?(?:answer|method|rows?|expressions?)?\s*(?:in|using|with|by)\s+(?:the (?:live |real )?)?Desmos\b|\b(?:we|I)\s+(?:ran|tested|checked)\s+[^.]*\b(?:live|real) Desmos\b/i.test(prose)) {
    issues.push("No live-engine evidence was supplied to the explanation call. Do not claim the method was tested or verified in Desmos.");
  }
  return issues;
}

/** Merge selected rows/readout with prose; browser verification happens later. */
export function presentMethod(entry: CacheEntry, method: Method, explanation: Explanation): Solution {
  const grounding = explanationGroundingIssues(entry.question, method, explanation);
  if (grounding.length) throw new ExplanationError(grounding.join(" "), "explanation_grounding");
  if (method.rows.length > 0 && explanation.purposes.length !== method.rows.length) {
    throw new ExplanationError(
      `purposes must have exactly one entry per calculator row: expected ${method.rows.length}, got ${explanation.purposes.length}.`,
    );
  }
  if (method.rows.length === 0 && explanation.steps.length === 0) {
    throw new ExplanationError("A technique without calculator rows needs 1–4 written steps.");
  }
  let consistent;
  try {
    consistent = deriveConsistentSolution({
      choices: entry.choices,
      result: method.result,
      answer: method.answer,
      readAnswer: explanation.readAnswer ?? "",
      expressionCount: method.rows.length,
      expressions: method.rows,
      approximate: isApproximationQuestion(entry.question),
      wholeNumber: isWholeNumberQuestion(entry.question),
    });
  } catch (error) {
    if (error instanceof AnswerConsistencyError) throw new ExplanationError(error.message, error.stage);
    throw error;
  }
  const solution: Solution = {
    status: "solved",
    question: entry.question,
    choices: consistent.choices,
    structure: entry.structure,
    trick: method.name,
    answer: consistent.answer,
    method: solutionMethodFor(method),
    why: explanation.why.trim(),
    handMath: method.rows.length ? handMathLine(explanation.handMath) : null,
    steps: method.rows.length ? [] : explanation.steps.map((step) => step.trim()),
    readAnswer: consistent.readAnswer,
    expressions: method.rows.map((row, index) => ({
      latex: row.latex,
      ...(row.table ? { table: row.table } : {}),
      purpose: explanation.purposes[index].trim(),
      ...(row.slider ? { slider: row.slider } : {}),
    })),
    result: consistent.result,
    answerState: method.answerState,
    parameters: method.parameters,
    conditionType: method.conditionType,
    distinguishes: method.distinguishes,
    graphBounds: method.graphBounds,
    clarification: null,
  };
  try {
    return repairGraphGuidance(sanitizeSolutionProse(solution));
  } catch (error) {
    if (error instanceof ProseLatexError) throw new ExplanationError(error.message, "prose_text");
    throw error;
  }
}

function describeRow(latex: string, slider: boolean): string {
  if (slider) return `This creates a slider for ${latex.split("=")[0].trim()}. Move it until the graph meets the condition in the question; then read the slider's value.`;
  if (/\\sim(?![A-Za-z])|~/.test(latex)) return "The ~ sign asks Desmos to adjust the unknown numbers until both sides match. This finds the numbers needed for the later rows; look for them below this line.";
  if (/^\s*[A-Za-z](?:_\{[^{}]*\})?\s*=\s*(?:\\left)?\[/.test(latex)) return "This stores the displayed inputs as a list so the following row can test them together.";
  if (/^\s*[A-Za-z](?:_\{[^{}]*\})?\s*\([^()]*\)\s*=/.test(latex)) return "This gives the calculation a name, so a later row can use it without typing it again.";
  if (/^\s*[xy]\s*=/.test(latex)) return "This draws the equation so you can see the points that make it true. The result instructions tell you which point or part of the graph to read.";
  if (/^\s*[A-Za-z](?:_\{[^{}]*\})?\s*\([^()]*\)\s*$/.test(latex)) return "This uses the value inside the parentheses in the calculation defined above. Desmos shows the result so you can use it in your answer.";
  return "This row is part of the calculator setup. Its detailed role could not be loaded; retry the explanation for the full walkthrough.";
}

/**
 * When the explanation call fails or times out, the calculator and answer are
 * still shown with a minimal generated summary instead of failing the solve.
 * Never cached, so a later request can still generate the real explanation.
 */
export function fallbackExplanation(method: Method): Explanation {
  return {
    why: `The detailed explanation for ${method.name} did not load. Retry the explanation to see how the given information leads to the answer.`,
    handMath: needsHandMath(method) ? `Besides typing the rows, this method needs ${method.cost.derivationSteps + method.cost.oneOffFacts} short step(s) done by hand; retry the explanation to see them.` : null,
    purposes: method.rows.map((row) => row.table ? "Use +, then Table in Desmos. Copy the displayed pairs into the named columns, keeping each point’s x and y together on one row; the following regression uses these columns. The detailed source explanation did not load; retry it before relying on these coordinates." : describeRow(row.latex, Boolean(row.slider))),
    readAnswer: null,
    steps: method.rows.length ? [] : ["The written steps did not load. Retry the explanation to see the calculation that produces the answer."],
  };
}
