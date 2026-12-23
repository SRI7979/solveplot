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

async function priceFor(stripe: Stripe, offer: Offer) {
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
          name: "SolvePlot " + offer.name + (offer.date ? " through " + offer.date + " (Eastern time)" : ""),
        },
      },
      { idempotencyKey: lookup_key },
    ));
  if (
    price.livemode ||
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
  params.branding_settings = {
    display_name: "SolvePlot",
    background_color: "#101a34",
    button_color: { plus: "#89d9ff", monthly: "#ffd373", sat: "#73f1ca" }[offer.plan],
    border_style: "pill",
  };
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
  if (!parent && saved.embedded) {
    params.ui_mode = "embedded_page";
    params.return_url = params.success_url;
    delete params.success_url;
    delete params.cancel_url;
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

// Re-read Stripe on returns, webhooks and account visits. Never grant from URL parameters or event order.
export async function reconcile(stripe: Stripe, db: DatabaseSync, order: Purchase, now = Date.now() / 1000) {
  if (!order.session) return order;
  const offer: Offer & { parent?: boolean; payer?: string } = JSON.parse(order.offer);
  const session = await stripe.checkout.sessions.retrieve(order.session, {
    expand: ["line_items", "subscription.latest_invoice", "payment_intent.latest_charge"],
  });
  const payer = offer.payer ?? order.customer;
  const line = session.line_items?.data[0];
  if (
    session.livemode ||
    session.customer !== payer ||
    session.client_reference_id !== order.id ||
    session.amount_total !== offer.cents ||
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
          charge.paid &&
          charge.captured &&
          charge.amount === offer.cents &&
          charge.amount_captured === offer.cents &&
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
        sub.customer !== payer ||
        sub.items.data.length !== 1 ||
        sub.items.data[0].price.id !== order.price
      )
        throw Error("Subscription mismatch");
      const invoice = sub.latest_invoice;
      if (["canceled", "incomplete_expired"].includes(sub.status)) state = "closed";
      else if (
        invoice &&
        typeof invoice !== "string" &&
        invoice.status === "paid" &&
        invoice.amount_paid === offer.cents &&
        invoice.currency === "usd" &&
        invoice.customer === payer &&
        sub.status === "active" &&
        sub.items.data[0].current_period_end > now
      ) {
        until = sub.items.data[0].current_period_end;
        state = sub.cancel_at_period_end ? "ending" : "paid";
      } else state = "attention";
    }
  }
  db.prepare("UPDATE purchases SET state=?,until=?,revision=revision+1 WHERE id=? AND revision=?").run(
    state,
    until,
    order.id,
    order.revision,
  );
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
