import { accountEntitlements } from "@/lib/billing/account";
import { notFound } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { offers } from "@/lib/billing/offers";
import { invoiceHistory } from "@/lib/billing/sandbox";
import Subscription from "./subscription";
export const dynamic = "force-dynamic";
export const metadata = { title: "Subscription | SolvePlot", robots: { index: false, follow: false } };
export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  return (
    <HistoryShell active="settings" authenticated={!!user} {...user} fullWidth>
      <Subscription
        verified={user ? await accountEntitlements().catch(() => null) : undefined}
        offers={offers()}
        invoices={user ? await invoiceHistory(user.id).catch(() => null) : undefined}
      />
    </HistoryShell>
  );
}
