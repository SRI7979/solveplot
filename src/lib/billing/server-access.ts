import "server-only";
import { planAccess } from "./access";
import { liveAccess } from "./live";

export async function studyAccess(userId?: string) {
  if (
    process.env.VERCEL_ENV !== "production" ||
    process.env.SOLVEPLOT_LIVE_SALES !== "enabled"
  )
    return null;
  return planAccess(userId ? await liveAccess(userId) : null).features;
}
