import { effectivePlan, type Grant } from "./grants";
import { planAccess } from "./access";
import type { SupabaseClient } from "@supabase/supabase-js";

type Purchase = NonNullable<Parameters<typeof planAccess>[0]> & {
  parent?: boolean; date?: string; orderId?: string;
};
export async function usageSummary(user: {id: string}, purchase: Purchase | null, grant: Grant | null, db: SupabaseClient | null) {
  const effective = effectivePlan(purchase, grant);
  const access = planAccess(effective);
  const allowance = access.included.allowance;
  const live = !!db;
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
