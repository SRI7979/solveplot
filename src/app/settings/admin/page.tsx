import { notFound } from "next/navigation";
import { owner } from "@/lib/billing/admin";
import { easternDate } from "@/lib/billing/checkout";
import HistoryShell from "@/app/history/history-shell";
import GrantPanel from "./panel";
export const metadata = { title: "Admin | SolvePlot", robots: { index: false, follow: false } };
export default async function Page() {
  const email = await owner();
  if (!email) notFound();
  return (
    <HistoryShell active="settings" authenticated email={email} fullWidth>
      <GrantPanel email={email} today={easternDate.format(new Date())} />
    </HistoryShell>
  );
}
