import { z } from "zod";

/** A compact deliverable audit, not the model's private reasoning. Optional
 * on stored legacy methods; the strict API schema asks new candidates for it. */
export const completionSchema = z.object({
  answerBridge: z.string().trim().min(1).max(600),
  verification: z.string().trim().min(1).max(800),
  // A feasible instance for a checkable claim, never an instruction to type
  // the answer. Empty when a numeric witness is not applicable.
  witness: z.array(z.object({ symbol: z.string().regex(/^[a-z]$/), value: z.number().finite() }).strict()).max(8),
  unresolved: z.array(z.string().trim().min(1).max(180)).max(6),
}).strict();
export type WorkflowCompletion = z.infer<typeof completionSchema>;

export function completionIssue(completion: WorkflowCompletion | null | undefined): string | null {
  if (!completion) return null; // Legacy compatibility is not certification.
  if (completion.unresolved.length) return `The method leaves work unresolved: ${completion.unresolved.join("; ")}. Finish the calculator-to-answer bridge before recommending it.`;
  if (new Set(completion.witness.map(item => item.symbol)).size !== completion.witness.length) return "The completion witness assigns a symbol more than once.";
  return null;
}
