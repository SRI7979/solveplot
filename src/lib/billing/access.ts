import { tools, locked, type Feature } from "./preview-gates";
import { daily, extraTools } from "./preview";
import type { Offer } from "./offers";

export const benefits = {
  plus: [
    "All Math, Desmos and English lessons",
    "Practice analysis",
    "Advanced study planner with adaptive review",
    "Three end-of-course tests",
    "Vocabulary sets",
    "All four timed Math practice tests",
    "Five-minute Question Rush",
    "Mistake notebook",
  ],
  monthly: ["Our most capable Tutor model", "Higher Solver and Tutor limits", ...extraTools],
} as const;

type VerifiedPurchase = { plan?: Offer["plan"]; state: string; until?: number | null };
export function planAccess(purchase?: VerifiedPurchase | null, now = Date.now() / 1000) {
  const paid = purchase && (purchase.state === "complimentary"
    ? purchase.until === null || (purchase.until ?? 0) > now
    : ["paid", "ending"].includes(purchase.state) && (purchase.until ?? 0) > now);
  const plan = paid && purchase.plan ? purchase.plan : "free";
  const pro = plan === "monthly" || plan === "sat";
  const plus = plan !== "free";
  return {
    plan,
    features: Object.fromEntries(
      (Object.keys(tools) as Feature[]).map((feature) => [feature, !locked({ plan }, feature)]),
    ) as Record<Feature, boolean>,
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
