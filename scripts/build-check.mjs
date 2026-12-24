if (process.env.VERCEL_ENV === "production") {
  const publicPlans = process.env.NEXT_PUBLIC_PAID_PLANS === "1";
  const sales = process.env.SOLVEPLOT_LIVE_SALES === "enabled";
  if (publicPlans !== sales)
    throw Error("Plan UI and payment settings must match");
  if (sales || process.env.VERIFY_BILLING === "1")
    await import("./check-live.mjs");
}
