import { z } from "zod";
import { parseNumber, numbersMatch } from "./answer-consistency";
import { candidateSchema, type MethodSelection } from "./strategy-selection";
import { compareMethods, rowSignature } from "./method-scoring";

export const SIMPLICITY_REVIEW_VERSION = "student-work-review-v1";
/** An observable problem/workflow audit, not a chain-of-thought request.
 * Grounding is kept in eval diagnostics, never treated as mathematical proof. */
export const simplicityReviewSchema = z.object({
  givens: z.array(z.string().max(400)).max(12),
  target: z.string().max(250),
  conditions: z.array(z.string().max(250)).max(8),
  avoidableStudentWork: z.array(z.string().max(250)).max(8),
  candidates: z.array(candidateSchema).max(3),
}).strict();

export const SIMPLICITY_REVIEW_INSTRUCTIONS = `You are an independent student-work reviewer for SolvePlot. A working method is not necessarily the easiest method. Search again, from the original givens, for a complete practical Desmos workflow that asks the student to do less.
First record the original givens, requested target and essential conditions separately. These are short facts, not a reasoning trace. Identify observable avoidable student work in the current methods. Then propose up to three genuinely competitive executable workflows, including a different representation of the SAME technique when useful. Return no candidates if none improves the workflow.
Priority: correctness and all constraints; Desmos doing the work; least student inference, memorized facts, algebra, invented/derived constants and manual substitution; simplest construction from copied givens; fewest interactions; only then fewest rows. Two short copied rows can be easier than one expanded bracket expression. Never recommend an opaque nested filter or enumerator just to avoid one clearly disclosed concept.
Try preserving the original equation and replacing = with ~, renaming reserved graph variables only when needed. Reuse shared input lists or tables instead of expanding the same expression with each numeric substitution. Prefer graph features when they expose the target directly. Keep meaningful alternatives. Do not add graph rows after the answer is already displayed unless they supply evidence actually needed for correctness.
Every candidate must include all rows, a precise readout and honest studentWork/cost/completion. Explain any introduced list/variable in the completion answerBridge. Do not smuggle an answer, computed coefficient, manually substituted bracket or unstated geometric fact into a zero-work cost.
Do not sacrifice completeness: a fit at a few points is not proof of a general nonlinear identity or a global optimum; keep domain, uniqueness, integer and positivity requirements. Graphical checks must identify what to click/read. Matching the existing answer is only a consistency check, not evidence the method works. Do not invent Desmos behavior. No changes to the question or answer choices. No lengthy student-facing explanation here.`;

/** Strict agreement before merging: an optional optimization cannot silently
 * change the answer. Ambiguous symbolic reformulations are conservatively
 * retained for a later solve instead of replacing a usable method. */
export function agreesWithAnswer(left: { answer: string; result: { choiceLabel: string | null } }, right: { answer: string; result: { choiceLabel: string | null } }): boolean {
  if (left.result.choiceLabel || right.result.choiceLabel) return Boolean(left.result.choiceLabel && left.result.choiceLabel === right.result.choiceLabel);
  const a = parseNumber(left.answer), b = parseNumber(right.answer);
  if (a !== null && b !== null) return numbersMatch(a, b);
  return left.answer.replace(/\s+/g, "") === right.answer.replace(/\s+/g, "");
}

/** Keep the already-selected winner on a tie or worse challenger. Preserve
 * the old executable representation behind the engine gate as a fallback. */
export function acceptSimplicityMerge(primary: MethodSelection, merged: MethodSelection): MethodSelection {
  const before = primary.methods.find(method => method.id === primary.winnerId && !method.rejected);
  const after = merged.methods.find(method => method.id === merged.winnerId && !method.rejected);
  if (!before || !after || !agreesWithAnswer(before, after) || compareMethods(after, before) >= 0) return primary;
  // A source-specific proof guard deliberately overrode ordinary effort
  // ranking. An optional review must not undo that correctness preference.
  if (primary.methods.some(method => !method.rejected && !method.fallbackFor && compareMethods(method, before) < 0)) return primary;
  const retained = merged.methods.some(method => !method.rejected && method.id === before.id && rowSignature(method.rows) === rowSignature(before.rows));
  if (retained) return merged;
  return { ...merged, methods: [...merged.methods, { ...before, id: `${before.id}-before-review`, badges: [], fallbackFor: after.id }] };
}
