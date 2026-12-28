import type Stripe from "stripe";
import type {Offer} from "./offers";
import {easternDate} from "./checkout";
import {checkoutDiscount} from "./checkout-style";
export async function verifyPurchase(stripe: Stripe, order: Purchase, now: number, live: boolean) {
  if (!order.session) throw Error("Missing checkout");
  const offer: Offer & { parent?: boolean; payer?: string } = JSON.parse(order.offer);
  const session = await stripe.checkout.sessions.retrieve(order.session, {
    expand: ["line_items", "subscription.latest_invoice", "payment_intent.latest_charge"],
  });
  const payer = offer.payer ?? order.customer;
  const line = session.line_items?.data[0];
  const total = session.amount_total ?? 0;
  const discount = checkoutDiscount(session);
  const tax = live ? (session.total_details?.amount_tax ?? 0) : 0;
  const expectedTotal = offer.cents - discount + tax;
  const validTotal = discount
    ? session.amount_subtotal === offer.cents && total === expectedTotal
    : total === offer.cents || (live && session.amount_subtotal === offer.cents && total === expectedTotal);
  if (
    session.livemode !== live ||
    session.customer !== payer ||
    session.client_reference_id !== order.id ||
    !validTotal ||
    (live && session.amount_subtotal != null && session.amount_subtotal !== offer.cents) ||
    session.currency !== "usd" ||
    line?.price?.id !== order.price ||
    line.quantity !== 1 ||
    session.line_items?.data.length !== 1 ||
    session.metadata?.plan !== offer.plan ||
    session.metadata?.sat_date !== offer.date ||
    session.mode !== (offer.date ? "payment" : "subscription")
  )
    throw Error("Order mismatch");
  let state = session.status === "expired" ? "closed" : "pending";
  let until: number | null = null;
  if (session.status === "complete") {
    state =
      session.payment_status === "unpaid" &&
      typeof session.payment_intent === "object" &&
      session.payment_intent?.status === "requires_payment_method"
        ? "closed"
        : "processing";
    if (offer.date && offer.expires) {
      const intent = session.payment_intent;
      const charge = typeof intent === "object" && intent?.latest_charge;
      if (charge && typeof charge !== "string") {
        if (charge.refunded || charge.disputed || charge.amount_refunded > 0 || offer.expires <= now)
          state = "closed";
        else if (
          session.payment_status === "paid" &&
          intent &&
          typeof intent !== "string" &&
          intent.livemode === live &&
          intent.status === "succeeded" &&
          charge.livemode === live &&
          charge.customer === payer &&
          charge.paid &&
          charge.captured &&
          charge.amount === total &&
          charge.amount_captured === total &&
          charge.currency === "usd"
        ) {
          if (easternDate.format(charge.created * 1000) >= offer.date) state = "review";
          else {
            state = "paid";
            until = offer.expires;
          }
        }
      }
    } else {
      const sub = session.subscription;
      if (
        !sub ||
        typeof sub === "string" ||
        sub.livemode !== live ||
        sub.customer !== payer ||
        sub.items.data.length !== 1 ||
        sub.items.data[0].price.id !== order.price
      )
        throw Error("Subscription mismatch");
      const invoice = sub.latest_invoice;
      // Recurring discounts can end. Verify the current invoice independently
      // and still require a matching, captured and unreversed payment below.
      const invoiceDiscount =
        typeof invoice === "object" && invoice
          ? (invoice.total_discount_amounts ?? []).reduce((sum, d) => sum + d.amount, 0)
          : 0;
      if (["canceled", "incomplete_expired"].includes(sub.status)) state = "closed";
      else if (
        invoice &&
        typeof invoice !== "string" &&
        invoice.livemode === live &&
        invoice.status === "paid" &&
        ((!invoiceDiscount && invoice.amount_paid === offer.cents) ||
          ((live || discount > 0) &&
            (!invoiceDiscount || invoiceDiscount === discount) &&
            invoice.subtotal === offer.cents &&
            invoice.amount_paid === invoice.total &&
            invoice.total ===
              offer.cents -
                invoiceDiscount +
                (invoice.total_taxes ?? [])
                  .filter((t) => t.tax_behavior === "exclusive")
                  .reduce((sum, t) => sum + t.amount, 0))) &&
        invoice.currency === "usd" &&
        invoice.customer === payer &&
        sub.status === "active" &&
        sub.items.data[0].current_period_end > now &&
        (await settledInvoice(stripe, invoice.id, payer, invoice.amount_paid, live))
      ) {
        until = sub.items.data[0].current_period_end;
        state = sub.cancel_at_period_end ? "ending" : "paid";
      } else state = "attention";
    }
  }
  return { state, until };
}

export async function settledInvoice(
  stripe: Stripe,
  invoice: string,
  payer: string,
  cents: number,
  live = false,
) {
  const payments = await stripe.invoicePayments.list({
    invoice,
    status: "paid",
    limit: 2,
    expand: ["data.payment.payment_intent.latest_charge"],
  });
  const entry = payments.data[0];
  const intent = entry?.payment.payment_intent;
  const charge = typeof intent === "object" && intent?.latest_charge;
  return !!(
    payments.data.length === 1 &&
    !payments.has_more &&
    entry.livemode === live &&
    entry.amount_paid === cents &&
    entry.currency === "usd" &&
    entry.invoice === invoice &&
    intent &&
    typeof intent !== "string" &&
    intent.livemode === live &&
    intent.status === "succeeded" &&
    intent.customer === payer &&
    charge &&
    typeof charge !== "string" &&
    charge.livemode === live &&
    charge.customer === payer &&
    charge.paid &&
    charge.captured &&
    charge.amount_captured === cents &&
    charge.currency === "usd" &&
    !charge.refunded &&
    !charge.disputed &&
    charge.amount_refunded === 0
  );
}

// Personal-use SaaS, the category configured for SolvePlot in Managed Payments.
const productTaxCode = "txcd_10103000";

export async function priceFor(stripe: Stripe, offer: Offer, live = false) {
  const lookup_key = ["solveplot", offer.plan, offer.date, offer.cents].filter(Boolean).join("_");
  const recurring = offer.plan !== "sat";
  const name = "SolvePlot " + offer.name + (offer.date ? " through " + offer.date + " (Eastern time)" : "");
  const prices = await stripe.prices.list({
    lookup_keys: [lookup_key],
    limit: 1,
    expand: ["data.product"],
  });
  const price =
    prices.data[0] ??
    (await stripe.prices.create(
      {
        lookup_key,
        currency: "usd",
        unit_amount: offer.cents,
        ...(recurring ? { recurring: { interval: "month" as const } } : {}),
        product_data: { name, tax_code: productTaxCode },
        expand: ["product"],
      },
      { idempotencyKey: lookup_key },
    ));
  if (
    price.livemode !== live ||
    !price.active ||
    price.currency !== "usd" ||
    price.unit_amount !== offer.cents ||
    (recurring
      ? price.recurring?.interval !== "month" ||
        price.recurring.interval_count !== 1 ||
        price.recurring.usage_type !== "licensed"
      : price.type !== "one_time")
  )
    throw Error("Unexpected price");
  let product = price.product;
  if (
    typeof product !== "object" || !product || product.deleted || !product.active ||
    product.livemode !== live || product.name !== name
  )
    throw Error("Unexpected checkout product");
  // Older sandbox products had no tax code. Never reclassify a live product
  // or overwrite a deliberately chosen category during a student's purchase.
  if (!live && !product.tax_code)
    product = await stripe.products.update(product.id, { tax_code: productTaxCode });
  const code = typeof product.tax_code === "string" ? product.tax_code : product.tax_code?.id;
  if (code !== productTaxCode) throw Error("Unexpected checkout product tax code");
  return price.id;
}

export type Purchase = {
  id: string;
  customer: string;
  offer: string;
  price: string;
  session: string | null;
  state: string;
  until: number | null;
  revision: number;
};
