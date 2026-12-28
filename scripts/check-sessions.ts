import { offers } from "../src/lib/billing/offers";
import { priceFor, verifyPurchase } from "../src/lib/billing/verification";
import { createOrderSession } from "../src/lib/billing/checkout";
import type Stripe from "stripe";
import { randomUUID } from "node:crypto";

// Only run from an explicitly requested pre-release check. No card or payment.
export async function checkSessions(stripe: Stripe) {
  const customer = await stripe.customers.create({
    description: "SolvePlot deployment verification (no payment)",
  });
  try {
    for (const offer of offers()) {
      console.log("Checking price", offer.plan);
      const price = await priceFor(stripe, offer, true);
      const embedded = process.env.VERIFY_PARENT !== "1";
      const id = randomUUID();
      console.log("Checking checkout");
      const session = await createOrderSession(stripe, offer, {
        customerId: customer.id,
        siteOrigin: "https://solveplot.com",
        price,
        orderId: id,
        parent: !embedded,
        embedded,
      });
      const order = {
        id,
        customer: customer.id,
        offer: JSON.stringify(offer),
        price,
        session: session.id,
        state: "pending",
        until: null,
        revision: 0,
      };
      try {
        console.log("Checking open");
        const check = await verifyPurchase(stripe, order, Date.now() / 1000, true);
        if (
          (embedded ? session.ui_mode !== "embedded_page" || !session.client_secret : !session.url) ||
          session.amount_subtotal !== offer.cents ||
          check.state !== "pending" ||
          check.until
        )
          throw Error();
      } finally {
        await stripe.checkout.sessions.expire(session.id);
      }
      console.log("Checking expired");
      const closed = await verifyPurchase(stripe, order, Date.now() / 1000, true);
      if (closed.state !== "closed" || closed.until) throw Error();
      console.log("Verified open and expired checkout", offer.name, offer.date ?? "monthly", offer.cents);
    }
  } finally {
    await stripe.customers.del(customer.id);
  }
}
