import { daily, extraTools } from "./preview";
import type { Offer } from "./offers";

export const benefits = {
  plus: ["All Math, Desmos and English lessons", "Practice analysis", "Advanced study planner"],
  monthly: ["Our most capable Tutor model", "Higher Solver and Tutor limits", ...extraTools],
} as const;

type VerifiedPurchase = { plan?: Offer["plan"]; state: string; until?: number | null };
export function planAccess(purchase?: VerifiedPurchase | null, now = Date.now() / 1000) {
  const paid = purchase && ["paid", "ending"].includes(purchase.state) && (purchase.until ?? 0) > now;
  const plan = paid && purchase.plan ? purchase.plan : "free";
  const pro = plan === "monthly" || plan === "sat";
  const plus = plan !== "free";
  return {
    plan,
    included: {
      lessonsPerSection: plus ? "all" : "first",
      analysis: plus,
      advancedPlanner: plus,
      allowance: daily[pro ? "monthly" : plus ? "plus" : "free"],
      topTutorModel: plus,
      printableSheets: pro,
      higherLimits: plus,
      reviewTools: pro,
    },
    // Preview never restricts study content or changes model spending and safety limits.
    preview: true,
    available: { lessonsPerSection: "all", analysis: true, advancedPlanner: true },
  } as const;
}
