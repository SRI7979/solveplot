import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { liveSummary, salesEnabled } from "@/lib/billing/live";
import { offers } from "@/lib/billing/offers";
import { sandbox, summary } from "@/lib/billing/sandbox";
import PaymentForm from "./payment-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secure checkout | SolvePlot", robots: { index: false, follow: false } };

export default async function Checkout({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string; date?: string }>;
}) {
  const query = await searchParams;
  if (
    process.env.NODE_ENV === "development" &&
    query.preview &&
    sandbox() &&
    (await headers()).get("host") === "localhost:4319"
  ) {
    const plan = query.preview === "pro" ? "monthly" : query.preview;
    const offer = offers().find((o) => o.plan === plan && (!query.date || o.date === query.date));
    if (!offer) notFound();
    return <PaymentForm key={offer.date ?? offer.plan} offer={offer} preview test />;
  }

  const live = salesEnabled();
  if (!live && !sandbox()) notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/plans");
  const purchase = await (live ? liveSummary(user.id, true) : summary(user.id)).catch(() => null);
  if (!purchase?.embedded || purchase.parent || !purchase.resumable || purchase.state !== "pending")
    redirect("/plans");
  const { plan, name, date, cents } = purchase;
  return <PaymentForm offer={{ plan, name, date, cents }} test={!live} />;
}
