import { liveStripe, liveWebhook } from "@/lib/billing/live";
import {
  sandbox,
  openLedger,
  webhookOrder,
  reconcile,
} from "@/lib/billing/sandbox";

export async function POST(request: Request) {
  const live = liveStripe();
  if (live) return liveWebhook(request, live);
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
  let customer =
    "customer" in obj && typeof obj.customer === "string" ? obj.customer : null;
  if (obj.object === "dispute" || obj.object === "refund") {
    try {
      const charge =
        typeof obj.charge === "string"
          ? await stripe.charges.retrieve(obj.charge)
          : obj.charge;
      if (charge && !charge.livemode && typeof charge.customer === "string")
        customer = charge.customer;
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  if (customer) {
    const db = openLedger();
    try {
      if (db.prepare("SELECT 1 FROM processed_events WHERE id=?").get(event.id))
        return new Response(null, { status: 200 });
      const order = webhookOrder(db, customer);
      if (order) {
        if (
          !order.session &&
          obj.object === "checkout.session" &&
          obj.client_reference_id === order.id
        ) {
          // Recover if the server exited between creating Checkout and saving its ID.
          db.prepare(
            "UPDATE purchases SET session=? WHERE id=? AND session IS NULL",
          ).run(obj.id, order.id);
          order.session = obj.id;
        }
        if (!order.session) return new Response(null, { status: 503 });
        await reconcile(stripe, db, order);
        db.prepare(
          "INSERT OR IGNORE INTO processed_events(id,completed) VALUES(?,unixepoch())",
        ).run(event.id);
      }
    } catch {
      return new Response(null, { status: 500 });
    } finally {
      db.close();
    }
  }
  return new Response(null, { status: 200 });
}
