import { liveStripe, liveSummary } from "@/lib/billing/live";
import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { planAccess } from "./access";
import { sandbox, summary } from "./sandbox";

// Only the authenticated session identifies the student. Browser preview data,
// parent email addresses and Checkout return parameters never select an account.
export async function accountEntitlements() {
  const user = await getCurrentUser();
  if (!user) return null;
  const live = liveStripe();
  if (!live && !sandbox()) throw new Error("Sandbox unavailable");
  const purchase = live ? await liveSummary(user.id) : await summary(user.id);
  const access = planAccess(purchase);
  return {
    environment: live ? "live" : "sandbox",
    enforced: !!live && process.env.SOLVEPLOT_LIVE_SALES==="enabled",
    plan: access.plan,
    state: purchase?.state ?? "free",
    date: purchase?.date,
    parent: purchase?.parent ?? false,
    through: access.plan === "free" ? null : (purchase?.until ?? null),
    features: access.features,
    limits: access.included.allowance,
  };
}
