import type Stripe from "stripe";
import { z } from "zod";
import { styleCheckout } from "./checkout-style";
import type { Offer } from "./offers";

export const selection = z.union([
  z.strictObject({ plan: z.enum(["monthly", "plus"]) }),
  z.strictObject({ plan: z.literal("sat"), date: z.iso.date() }),
]);

export type CheckoutCatalog = {
  monthlyPriceId?: string;
  plusPriceId?: string;
  satPriceByDate: ReadonlyMap<string, string>;
};

type CheckoutContext = {
  // Load these from verified account records and site configuration.
  customerId: string;
  siteOrigin: string;
  catalog: CheckoutCatalog;
};

export const easternDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Pure construction only. The selection is the only input from the browser. */
export function buildCheckoutParams(
  input: unknown,
  { customerId, siteOrigin, catalog }: CheckoutContext,
  now = new Date(),
): Stripe.Checkout.SessionCreateParams {
  const choice = selection.parse(input);
  const origin = new URL(siteOrigin);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (
    origin.origin !== siteOrigin ||
    !(origin.protocol === "https:" || (local && origin.protocol === "http:"))
  ) {
    throw new Error("Invalid checkout origin");
  }
  if (!/^cus_[a-zA-Z0-9]+$/.test(customerId)) throw new Error("Missing Stripe customer");

  // Proposed sales cutoff is the start of test day in US Eastern time.
  if (choice.plan === "sat" && choice.date <= easternDate.format(now)) {
    throw new Error("SAT date is no longer on sale");
  }
  const price =
    choice.plan === "sat"
      ? catalog.satPriceByDate.get(choice.date)
      : choice.plan === "plus"
        ? catalog.plusPriceId
        : catalog.monthlyPriceId;
  if (!price || !/^price_[a-zA-Z0-9]+$/.test(price)) throw new Error("Offer unavailable");

  const shared = {
    integration_identifier: "solveplot_web_mqtzjvks",
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    success_url: siteOrigin + "/plans?checkout=return",
    cancel_url: siteOrigin + "/plans?checkout=cancel",
  };
  if (choice.plan !== "sat") {
    const metadata = { plan: choice.plan };
    return { ...shared, mode: "subscription", metadata, subscription_data: { metadata } };
  }
  const metadata = { plan: choice.plan, sat_date: choice.date };
  return {
    ...shared,
    mode: "payment",
    metadata,
    payment_intent_data: { metadata },
  };
}

// Managed Payments owns the payment methods, submit copy and invoices. Build
// both student and parent requests here so no caller adds incompatible fields.
export function createOrderSession(
  stripe: Stripe,
  offer: Offer,
  order: {
    customerId: string;
    siteOrigin: string;
    price: string;
    orderId: string;
    parent: boolean;
    embedded: boolean;
  },
) {
  const { price, orderId, parent } = order;
  const params = buildCheckoutParams(
    offer.date ? { plan: "sat", date: offer.date } : { plan: offer.plan },
    {
      customerId: order.customerId,
      siteOrigin: order.siteOrigin,
      catalog: {
        plusPriceId: price,
        monthlyPriceId: price,
        satPriceByDate: new Map([[offer.date ?? "", price]]),
      },
    },
  );
  if (parent) {
    params.success_url = "https://solveplot.com/";
    delete params.cancel_url;
  }
  styleCheckout(params, offer.plan, !parent && order.embedded);
  params.client_reference_id = orderId;
  return stripe.checkout.sessions.create(params, { idempotencyKey: orderId });
}
