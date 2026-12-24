import { styleCheckout } from "../src/lib/billing/checkout-style";
import { offers } from "../src/lib/billing/offers";
import { priceFor, verifyPurchase } from "../src/lib/billing/sandbox";
import { buildCheckoutParams } from "../src/lib/billing/checkout";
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
      const record = await stripe.prices.retrieve(price, { expand: ["product"] });
      const product = record.product;
      if (typeof product === "string" || product.deleted || !product.name.startsWith("SolvePlot "))
        throw Error("Product mismatch");
      if (!product.tax_code) await stripe.products.update(product.id, { tax_code: "txcd_10103000" });
      const params = buildCheckoutParams(
        offer.date ? { plan: "sat", date: offer.date } : { plan: offer.plan },
        {
          customerId: customer.id,
          siteOrigin: "https://solveplot.com",
          catalog: {
            plusPriceId: price,
            monthlyPriceId: price,
            satPriceByDate: new Map([[offer.date ?? "", price]]),
          },
        },
      );
      if (process.env.VERIFY_PARENT === "1") {
        params.success_url = "https://solveplot.com/";
        delete params.cancel_url;
      }
      const embedded = process.env.VERIFY_PARENT !== "1";
      styleCheckout(params, offer.plan, embedded);
      const id = randomUUID();
      console.log("Checking checkout");
      const session = await stripe.checkout.sessions.create({
        ...params,
        client_reference_id: id,
        invoice_creation: undefined,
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
