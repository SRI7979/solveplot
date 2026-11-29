import { getCurrentUser } from "@/lib/auth";
import { getProblem } from "@/lib/problem-history";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { routeSolveCache } from "@/lib/solve-cache";
import { createSupabaseUsageStore } from "@/lib/spend";
import { routeTelemetry } from "@/lib/route-telemetry";
import { after } from "next/server";

import { createTutorHandler } from "@/lib/tutor-handler";
import { flushPostHogLogs } from "@/lib/posthog-logs";

export const runtime = "nodejs";
// One tutor call, aborted at TUTOR_TIMEOUT_MS (default 25 s) or this limit minus 3 s.
export const maxDuration = 40;

const handlePost = createTutorHandler({
  getCurrentUser: async () => {
    if (!getSupabaseConfig()) throw new Error("Supabase is not configured");
    return getCurrentUser();
  },
  getCache: () => routeSolveCache(createAdminClient()),
  // The student's own saved problem, read through their session (RLS).
  getProblem,
  getUsage: () => createSupabaseUsageStore(createAdminClient()),
  maxDurationSeconds: maxDuration,
  telemetry: routeTelemetry,
});

export async function POST(request: Request) {
  const response = await handlePost(request);
  after(flushPostHogLogs);
  return response;
}
