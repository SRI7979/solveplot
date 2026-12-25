import {priceFor, verifyPurchase, type Purchase} from "./verification";
export {priceFor, verifyPurchase, settledInvoice,type Purchase} from "./verification";
import { styleCheckout } from "./checkout-style";
import Stripe from "stripe";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { buildCheckoutParams } from "./checkout";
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
