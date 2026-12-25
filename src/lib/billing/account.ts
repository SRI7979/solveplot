import { createAdminClient } from "@/lib/supabase/admin";
import { accountGrant } from "./admin";
import { effectivePlan } from "./grants";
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
  const live = liveStripe() || process.env.SOLVEPLOT_WORKER === "1";
  if (!live && !sandbox()) throw new Error("Sandbox unavailable");
  const purchase = live ? await liveSummary(user.id) : await summary(user.id);
  const grant = live ? await accountGrant(user.id).catch(() => null) : null;
  const effective = effectivePlan(purchase, grant);
  const access = planAccess(effective);
  const allowance = access.included.allowance;
  const db = live ? createAdminClient() : null;
  const snapshot = db ? await db.rpc("account_usage", {
    p_student: user.id, p_solves: allowance.solves,
    p_max: allowance.replies, p_advanced: allowance.advanced,
  }) : null;
  if (db && (snapshot?.error || !snapshot?.data?.slots || !snapshot.data.used))
    throw new Error("Account usage unavailable");
  const complimentary = effective?.state === "complimentary";
  const unlockId = complimentary
    ? grant?.unlockId
    : live && purchase && "orderId" in purchase && access.plan !== "free" ? purchase.orderId : undefined;
  return {
    environment: live ? "live" : "sandbox",
    enforced: !!live && process.env.SOLVEPLOT_LIVE_SALES === "enabled",
    plan: access.plan,
    unlockId,
    giftNote: complimentary ? grant?.note : undefined,
    gifted: complimentary || !!purchase?.parent,
    state: effective?.state ?? "free",
    date: complimentary ? grant?.date ?? undefined : purchase?.date,
    parent: purchase?.parent ?? false,
    through: access.plan === "free" ? null : (effective?.until ?? null),
    features: access.features,
    limits: allowance,
    slots: snapshot?.data.slots,
    used: snapshot?.data.used,
    serverTime: snapshot?.data.serverTime ?? Date.now(),
  };
}
