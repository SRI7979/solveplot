import { sandbox, openLedger, webhookOrder, reconcile } from "@/lib/billing/sandbox";

export async function POST(request: Request) {
  const stripe = sandbox();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response(null, { status: 503 });
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event.livemode) return new Response(null, { status: 400 });
  const obj = event.data.object;
  if ("customer" in obj && typeof obj.customer === "string") {
    const db = openLedger();
    try {
      const order = webhookOrder(db, obj.customer);
      if (order) {
        if (!order.session) return new Response(null, { status: 503 });
        await reconcile(stripe, db, order);
      }
    } catch {
      return new Response(null, { status: 500 });
    } finally {
      db.close();
    }
  }
  return new Response(null, { status: 200 });
}
