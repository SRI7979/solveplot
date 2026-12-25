import {accountGrant} from "@/lib/billing/admin";
import {effectivePlan} from "@/lib/billing/grants";
import { liveSummary, salesEnabled } from "@/lib/billing/live";
import { notFound } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { planAccess } from "@/lib/billing/access";
import { offers, passBands } from "@/lib/billing/offers";
import { sandbox, summary } from "@/lib/billing/sandbox";
import PlanPicker from "./picker";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Plans & billing | SolvePlot",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ limit?: string }>;
}) {
  const live = salesEnabled();
  const production = live || process.env.SOLVEPLOT_WORKER === "1";
  if (!production && process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  const purchase = user
    ? await (production ? liveSummary(user.id, live) : summary(user.id)).catch(
        () => ({ state: "error" as const, name: "Billing" }),
      )
    : null;
  const grant = production && user ? await accountGrant(user.id).catch(()=>null) : null;
  return (
    <HistoryShell authenticated={!!user} {...user} active="plans" fullWidth>
      <PlanPicker
        initialLimit={(await searchParams).limit}
        access={planAccess(effectivePlan(purchase,grant))}
        grant={grant}
        bands={passBands}
        offers={offers()}
        connected={live || !!sandbox()}
        purchase={purchase}
      />
    </HistoryShell>
  );
}
