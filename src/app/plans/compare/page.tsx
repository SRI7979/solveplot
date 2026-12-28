import Link from "next/link";
import { notFound } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { Comparison } from "../comparison";
import s from "../plans.module.css";
export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  return (
    <HistoryShell authenticated={!!user} {...user} active="plans" fullWidth>
      <div className={s.lower}>
        <Comparison />
        <Link prefetch={false} className={s.jump} href="/plans#benefits">
          Compare SolvePlot plans →
        </Link>
      </div>
    </HistoryShell>
  );
}
