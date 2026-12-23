import { GuestAuthScope } from "@/components/guest-auth-provider";
import s from "../plans.module.css";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { sandbox, summary } from "@/lib/billing/sandbox";
import { planAccess } from "@/lib/billing/access";
import { offers, passBands } from "@/lib/billing/offers";
import PlanPicker from "../picker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secure checkout | SolvePlot", robots: { index: false, follow: false } };
export default async function Checkout() {
  if (!sandbox()) notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/plans");
  const purchase = await summary(user.id).catch(() => null);
  if (!purchase || purchase.parent || !purchase.resumable || purchase.state !== "pending") redirect("/plans");
  return (
    <GuestAuthScope authenticated>
      <main className={s.checkout}>
        <PlanPicker
          checkout
          connected
          purchase={purchase}
          access={planAccess(purchase)}
          offers={offers()}
          bands={passBands}
        />
      </main>
    </GuestAuthScope>
  );
}
