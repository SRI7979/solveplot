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
  const live = liveStripe();
  if (!live && !sandbox()) throw new Error("Sandbox unavailable");
  const purchase = live ? await liveSummary(user.id) : await summary(user.id);
  const grant = live ? await accountGrant(user.id).catch(() => null) : null;
  const effective = effectivePlan(purchase, grant);
  const access = planAccess(effective);
  const allowance = access.included.allowance;
  const db = live ? createAdminClient() : null;
  // Fetch only the reservation that frees the next slot, even after a downgrade.
  const index = allowance.solves - 1;
  const [slots, solves] = db ? await Promise.all([
    db.rpc("tutor_slots", {
      p_student: user.id, p_max: allowance.replies, p_advanced: allowance.advanced,
    }),
    db.from("daily_solves").select("created_at").eq("user_id", user.id)
      .gt("created_at", new Date(Date.now() - 86400000).toISOString())
      .order("created_at", { ascending: false }).range(index, index),
  ]) : [];
  const solveAt = solves?.data?.[0]?.created_at;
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
    date: purchase?.date,
    parent: purchase?.parent ?? false,
    through: access.plan === "free" ? null : (effective?.until ?? null),
    features: access.features,
    limits: allowance,
    slots: live ? { ...slots?.data, solves: solveAt ? Date.parse(solveAt) + 86400000 : undefined } : undefined,
    serverTime: Date.now(),
  };
}
