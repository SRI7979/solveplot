import { checkoutDiscount, styleCheckout } from "./checkout-style";
import Stripe from "stripe";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { buildCheckoutParams, easternDate } from "./checkout";
import type { Offer } from "./offers";

export const origin = "http://localhost:4319";

export function sandbox() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (process.env.NODE_ENV !== "development" || !key?.startsWith("sk_test_")) return null;
  return new Stripe(key, { maxNetworkRetries: 1, timeout: 12000 });
}

// Isolate test purchases from the shared Supabase project. Only the server opens this file.
export function openLedger(memory = false) {
  const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
  const folder = join(process.cwd(), ".solveplot-debug");
  if (!memory) mkdirSync(folder, { recursive: true });
  const db = new sqlite.DatabaseSync(memory ? ":memory:" : join(folder, "stripe-test.sqlite"));
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS processed_events (id TEXT PRIMARY KEY, completed INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS customers (account TEXT PRIMARY KEY, customer TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY, customer TEXT NOT NULL, offer TEXT NOT NULL, price TEXT NOT NULL,
      session TEXT UNIQUE, state TEXT NOT NULL DEFAULT 'pending', until INTEGER, revision INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_purchase ON purchases(customer) WHERE state != 'closed';
  `);
  return db;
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
export function webhookOrder(db: DatabaseSync, payer: string) {
  return db
    .prepare(
      "SELECT * FROM purchases WHERE state!='closed' AND COALESCE(json_extract(offer,'$.payer'),customer)=?",
    )
    .get(payer) as Purchase | undefined;
}
export function current(db: DatabaseSync, customer: string) {
  return db.prepare("SELECT * FROM purchases WHERE customer=? AND state!='closed'").get(customer) as
    Purchase | undefined;
}
export function customerFor(db: DatabaseSync, account: string) {
  return db.prepare("SELECT customer FROM customers WHERE account=?").get(account)?.customer as
    string | undefined;
}

export async function ensureCustomer(stripe: Stripe, db: DatabaseSync, account: string) {
  const known = customerFor(db, account);
  if (known) return known;
  const customer = await stripe.customers.create(
    { metadata: { solveplot: account } },
    { idempotencyKey: "solveplot-customer-" + account },
  );
  db.prepare("INSERT OR IGNORE INTO customers VALUES(?,?)").run(account, customer.id);
  const id = customerFor(db, account);
  if (!id) throw Error("Customer unavailable");
  return id;
}

export async function priceFor(stripe: Stripe, offer: Offer, live = false) {
  const lookup_key = ["solveplot", offer.plan, offer.date, offer.cents].filter(Boolean).join("_");
  const recurring = offer.plan !== "sat";
  const prices = await stripe.prices.list({ lookup_keys: [lookup_key], limit: 1 });
  const price =
    prices.data[0] ??
    (await stripe.prices.create(
      {
        lookup_key,
        currency: "usd",
        unit_amount: offer.cents,
        ...(recurring ? { recurring: { interval: "month" as const } } : {}),
        product_data: {
          ...(live ? { tax_code: "txcd_10103000" } : {}),
          name: "SolvePlot " + offer.name + (offer.date ? " through " + offer.date + " (Eastern time)" : ""),
        },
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
  return price.id;
}

export async function startSession(
  stripe: Stripe,
  db: DatabaseSync,
  customer: string,
  offer: Offer,
  parent = false,
  embed = false,
) {
  const price = await priceFor(stripe, offer);
  db.prepare("INSERT OR IGNORE INTO purchases(id,customer,offer,price) VALUES(?,?,?,?)").run(
    randomUUID(),
    customer,
    JSON.stringify({ ...offer, parent, embedded: embed && !parent }),
    price,
  );
  const order = current(db, customer);
  if (!order || order.price !== price || order.state !== "pending") return null;
  const saved = JSON.parse(order.offer);
  if (!!saved.parent !== parent) return null;
  if (parent && !saved.payer) {
    const payer = await stripe.customers.create(
      { metadata: { request: order.id } },
      { idempotencyKey: "parent-" + order.id },
    );
    saved.payer = payer.id;
    db.prepare("UPDATE purchases SET offer=? WHERE id=?").run(JSON.stringify(saved), order.id);
  }
  const params = buildCheckoutParams(offer.date ? { plan: "sat", date: offer.date } : { plan: offer.plan }, {
    customerId: saved.payer ?? customer,
    siteOrigin: origin,
    catalog: {
      plusPriceId: price,
      monthlyPriceId: price,
      satPriceByDate: new Map([[offer.date ?? "", price]]),
    },
  });
  styleCheckout(params, offer.plan, !!saved.embedded);
  params.custom_text = {
    submit: { message: "SolvePlot sandbox. Use test cards only. Study features stay free." },
  };
  if (parent) {
    params.success_url = "https://solveplot.com/";
    delete params.cancel_url;
    params.custom_text = {
      submit: {
        message: "Sandbox only. Use a test card. After payment, the student can refresh Plans in SolvePlot.",
      },
    };
  }
  const session = await stripe.checkout.sessions.create(
    { ...params, client_reference_id: order.id, allowed_payment_method_types: ["card"] },
    { idempotencyKey: order.id },
  );
  if (
    session.livemode ||
    (saved.embedded
      ? session.ui_mode !== "embedded_page" || !session.client_secret
      : !session.url || new URL(session.url).origin !== "https://checkout.stripe.com")
  )
    throw Error("Invalid session");
  db.prepare("UPDATE purchases SET session=? WHERE id=? AND session IS NULL").run(session.id, order.id);
  return saved.embedded ? "/plans/checkout" : session.url;
}

// A paid invoice stays paid even when its card charge is later reversed.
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

export async function portalFor(stripe: Stripe, customer: string) {
  const configs = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const config = configs.data.find(
    (c) =>
      !c.livemode &&
      c.metadata?.app === "solveplot-4319" &&
      c.features.subscription_cancel.enabled &&
      c.features.subscription_cancel.mode === "at_period_end" &&
      !c.features.subscription_update.enabled,
  );
  if (!config) throw Error("Missing sandbox portal configuration");
  return stripe.billingPortal.sessions.create({
    customer,
    configuration: config.id,
    return_url: origin + "/plans",
  });
}

// Re-read Stripe on returns, webhooks and account visits. Never grant from URL parameters or event order.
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

export async function reconcile(stripe: Stripe, db: DatabaseSync, order: Purchase, now = Date.now() / 1000) {
  if (!order.session) return order;
  const { state, until } = await verifyPurchase(stripe, order, now, false);
  const updated = db
    .prepare("UPDATE purchases SET state=?,until=?,revision=revision+1 WHERE id=? AND revision=?")
    .run(state, until, order.id, order.revision);
  if (!updated.changes) {
    const latest = current(db, order.customer);
    // Two delivery attempts can verify the same payment at once.
    if (
      (!latest && state === "closed") ||
      (latest?.id === order.id && latest.state === state && latest.until === until)
    )
      return latest;
    throw Error("Concurrent update. Retry reconciliation.");
  }
  return current(db, order.customer);
}

export async function summary(account: string) {
  const stripe = sandbox();
  if (!stripe) return null;
  const db = openLedger();
  try {
    const customer = customerFor(db, account);
    const existing = customer && current(db, customer);
    const order = existing && (await reconcile(stripe, db, existing));
    if (!order) return null;
    const offer: Offer & { parent?: boolean; payer?: string } = JSON.parse(order.offer);
    return {
      plan: offer.plan,
      name: offer.name,
      cents: offer.cents,
      date: offer.date,
      state: order.state,
      until: order.until,
      parent: !!offer.parent,
      resumable: !!order.session,
      embedded: !!(offer as { embedded?: boolean }).embedded,
    };
  } finally {
    db.close();
  }
}

// Show only invoice totals for payers tied to this account's local test orders.
// Parent contact details, payment methods and hosted invoice URLs stay private.
export async function invoiceHistory(account: string) {
  const stripe = sandbox();
  if (!stripe) return [];
  const db = openLedger();
  try {
    const customer = customerFor(db, account);
    if (!customer) return [];
    const orders = db
      .prepare("SELECT offer FROM purchases WHERE customer=? AND session IS NOT NULL ORDER BY rowid DESC")
      .all(customer);
    const payers = new Set<string>([customer]);
    for (const row of orders) {
      const offer = JSON.parse(String(row.offer));
      if (offer.parent && offer.payer) payers.add(offer.payer);
    }
    const groups = await Promise.all(
      [...payers].slice(0, 11).map(async (payer) => {
        const invoices = await stripe.invoices.list({ customer: payer, status: "paid", limit: 10 });
        return invoices.data
          .filter((i) => !i.livemode && i.customer === payer && i.currency === "usd")
          .map((i) => ({
            at: (i.status_transitions.paid_at ?? i.created) * 1000,
            cents: i.amount_paid,
            parent: payer !== customer,
          }));
      }),
    );
    return groups
      .flat()
      .sort((a, b) => b.at - a.at)
      .slice(0, 10);
  } finally {
    db.close();
  }
}
