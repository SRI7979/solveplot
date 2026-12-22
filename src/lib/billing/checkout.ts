import type Stripe from "stripe";
import { z } from "zod";

const selection = z.union([
  z.strictObject({ plan: z.literal("monthly") }),
  z.strictObject({ plan: z.literal("sat"), date: z.iso.date() }),
]);

export type CheckoutCatalog = {
  monthlyPriceId?: string;
  satPriceByDate: ReadonlyMap<string, string>;
};

type CheckoutContext = {
  // Load these from verified account records and site configuration.
  customerId: string;
  siteOrigin: string;
  catalog: CheckoutCatalog;
};

const easternDate = new Intl.DateTimeFormat("sv-SE", {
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
  if (origin.origin !== siteOrigin || !(origin.protocol === "https:" || (local && origin.protocol === "http:"))) {
    throw new Error("Invalid checkout origin");
  }
  if (!/^cus_[a-zA-Z0-9]+$/.test(customerId)) throw new Error("Missing Stripe customer");

  // Proposed sales cutoff is the start of test day in US Eastern time.
  if (choice.plan === "sat" && choice.date <= easternDate.format(now)) {
    throw new Error("SAT date is no longer on sale");
  }
  const price = choice.plan === "sat" ? catalog.satPriceByDate.get(choice.date) : catalog.monthlyPriceId;
  if (!price || !/^price_[a-zA-Z0-9]+$/.test(price)) throw new Error("Offer unavailable");

  const shared = {
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    success_url: siteOrigin + "/settings?checkout=return&session_id={CHECKOUT_SESSION_ID}",
    cancel_url: siteOrigin + "/settings?checkout=cancel",
  };
  if (choice.plan === "monthly") {
    const metadata = { plan: choice.plan };
    return { ...shared, mode: "subscription", metadata, subscription_data: { metadata } };
  }
  const metadata = { plan: choice.plan, sat_date: choice.date };
  return { ...shared, mode: "payment", metadata, payment_intent_data: { metadata } };
}
