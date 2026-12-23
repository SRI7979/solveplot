import { notFound } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { planAccess } from "@/lib/billing/access";
import { offers, passBands } from "@/lib/billing/offers";
import { sandbox, summary } from "@/lib/billing/sandbox";
import PlanPicker from "./picker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plans & billing | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  const purchase = user
    ? await summary(user.id).catch(() => ({ state: "error" as const, name: "Billing" }))
    : null;
  return (
    <HistoryShell authenticated={!!user} {...user} active="plans" fullWidth>
      <PlanPicker
        initialLimit={(await searchParams).limit}
        access={planAccess(purchase)}
        bands={passBands}
        offers={offers()}
        connected={!!sandbox()}
        purchase={purchase}
      />
    </HistoryShell>
  );
}
