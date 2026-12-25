import { createAdminClient } from "@/lib/supabase/admin";
import { accountGrant } from "./admin";
import { usageSummary } from "./usage-summary";
import { liveStripe, liveSummary } from "@/lib/billing/live";
import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { sandbox, summary } from "./sandbox";

// Only the authenticated session identifies the student. Browser preview data,
// parent email addresses and Checkout return parameters never select an account.
export async function accountEntitlements() {
  const user = await getCurrentUser();
  if (!user) return null;
  const live = process.env.SOLVEPLOT_WORKER === "1" || liveStripe();
  if (!live && !sandbox()) throw new Error("Sandbox unavailable");
  const purchase = live ? await liveSummary(user.id) : await summary(user.id);
  const grant = live ? await accountGrant(user.id).catch(() => null) : null;
  return usageSummary(user, purchase, grant, live ? createAdminClient() : null);
}
