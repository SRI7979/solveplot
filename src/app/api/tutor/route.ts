import { getCurrentUser } from "@/lib/auth";
import { getProblem } from "@/lib/problem-history";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { routeSolveCache } from "@/lib/solve-cache";
import { createSupabaseUsageStore } from "@/lib/spend";
import { routeTelemetry } from "@/lib/route-telemetry";
import { createTutorHandler } from "@/lib/tutor-handler";
import { getBankTutorContext } from "@/lib/question-bank-context";

export const runtime = "nodejs";
// One tutor call, aborted at TUTOR_TIMEOUT_MS (default 25 s) or this limit minus 3 s.
export const maxDuration = 40;

export const POST = createTutorHandler({
  getCurrentUser: async () => {
    if (!getSupabaseConfig()) throw new Error("Supabase is not configured");
    return getCurrentUser();
  },
  getCache: () => routeSolveCache(createAdminClient()),
  // The student's own saved problem, read through their session (RLS).
  getProblem,
  getBankContext: getBankTutorContext,
  async recordQuestion(student, id, request, answer) {
    const question = request.question ?? "Explain this step by step";
    const explanation = [answer.whyHere, answer.example?.description, ...(answer.example?.rows ?? [])]
      .filter(Boolean).join("\n\n");
    const { error, data } = await createAdminClient().rpc("save_tutor_thread", {
      p_student: student, p_id: id, p_revision: crypto.randomUUID(), p_base: null, p_import: false,
      p_english: null, p_turns: [{ question, title: answer.title, answer: answer.meaning, explanation }],
      p_practice: { source: request.source, selection: request.selection, question, answer },
    });
    if (error || !data) throw new Error("Could not sync answer");
  },
  getUsage: () => createSupabaseUsageStore(createAdminClient()),
  maxDurationSeconds: maxDuration,
  telemetry: routeTelemetry,
});
