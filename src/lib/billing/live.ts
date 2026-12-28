import { formResponse } from "./checkout-style";
import "server-only";
import {accountGrant} from "./admin";
import {effectivePlan} from "./grants";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPurchase, priceFor, type Purchase } from "./verification";
import { createOrderSession } from "./checkout";
import { resolveOffer, type Offer } from "./offers";

export const site = "https://solveplot.com";
export function liveStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (process.env.VERCEL_ENV !== "production" || !key?.startsWith("sk_live_")) return null;
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 1, timeout: 10000 });
}
export function salesEnabled() {
  return !!(
    liveStripe() &&
    process.env.STRIPE_WEBHOOK_SECRET?.trim().startsWith("whsec_") &&
    process.env.SOLVEPLOT_LIVE_SALES === "enabled"
  );
}
const orders = () => createAdminClient().from("live_orders");
type Row = Purchase & { student: string; created_at: string };
async function find(field: "student" | "customer", value: string) {
  const { data, error } = await orders().select("*").eq(field, value).neq("state", "closed").maybeSingle();
  if (error) throw error;
  return data as Row | null;
}
async function update(row: Row, patch: Partial<Pick<Row, "session" | "customer" | "state" | "until">>) {
  const { data, error } = await orders()
    .update({ ...patch, revision: row.revision + 1 })
    .eq("id", row.id)
    .eq("revision", row.revision)
    .select()
    .maybeSingle();
  if (error) throw error;
  if (data) return data as Row;

  // Checkout, invoice and subscription notifications can verify the same
  // revision in parallel. Only acknowledge a lost write if it already landed.
  const { data: current, error: readError } = await orders().select("*").eq("id", row.id).single();
  if (readError) throw readError;
  if (!current || current.revision <= row.revision ||
      !Object.entries(patch).every(([key, value]) => current[key] === value))
    throw Error("Concurrent order change");
  return current as Row;
}
async function sync(stripe: Stripe, row: Row) {
  if (!row.session) {
    // No link is issued until its ID is saved. Retire abandoned initializations.
    if (Date.parse(row.created_at) + 86400000 < Date.now()) return update(row, { state: "closed" });
    return row;
  }
  const verified = await verifyPurchase(stripe, row, Date.now() / 1000, true);
  return verified.state === row.state && verified.until === row.until ? row : update(row, verified);
}
export async function liveSummary(student: string, refresh = false) {
  let row = await find("student", student);
  if (!row) return null;
  if (refresh) row = await sync(liveStripe()!, row);
  if (row.state === "closed") return null;
  const offer: Offer & { parent: boolean; embedded?: boolean } = JSON.parse(row.offer);
  return {
    ...offer,
    orderId: row.id,
    state: row.state,
    until: row.until,
    resumable: !!row.session,
    embedded: !!offer.embedded,
  };
}
export async function liveAccess(student:string){
  const [purchase,grant]=await Promise.all([liveSummary(student),accountGrant(student).catch(()=>null)]);
  return effectivePlan(purchase,grant);
}
export async function liveWebhook(request: Request, stripe: Stripe) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response(null, { status: 503 });
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!event.livemode || (event.account && event.account !== "acct_1Upenm3Q6AFhjGjf"))
    return new Response(null, { status: 400 });
  let stage = "customer";
  try {
    const obj = event.data.object;
    let customer = "customer" in obj ? obj.customer : null;
    if (obj.object === "dispute" || obj.object === "refund") {
      const charge = typeof obj.charge === "string" ? await stripe.charges.retrieve(obj.charge) : obj.charge;
      customer = charge?.customer ?? null;
    }
    if (typeof customer === "string") {
      stage = "order";
      let row = await find("customer", customer);
      if (row && !row.session && obj.object === "checkout.session" && obj.client_reference_id === row.id)
        row = await update(row, { session: obj.id });
      // Replay and out-of-order delivery always read current Stripe state.
      stage = "reconciliation";
      if (row) await sync(stripe, row);
    }
    return new Response(null, { status: 200 });
  } catch {
    // Do not log request bodies, customer details or credentials.
    console.error("Stripe webhook needs a retry", { type: event.type, stage });
    return new Response(null, { status: 503 });
  }
}
export async function liveCheckout(stripe: Stripe, student: string, action: string, offer?: Offer) {
  const conflict = () =>
    Response.json({ error: "Refresh Plans to check your current purchase." }, { status: 409 });
  let row = await find("student", student);
  if (row) row = await sync(stripe, row);
  if (row?.state === "closed") row = null;
  if (row?.session) {
    const session = await stripe.checkout.sessions.retrieve(row.session);
    if (action === "cancel" && session.status === "open") {
      await stripe.checkout.sessions.expire(session.id);
      await sync(stripe, row);
      return Response.json({ url: "/plans" });
    }
    const saved = JSON.parse(row.offer);
    if (
      action === "resume" &&
      session.status === "open" &&
      (!saved.date || resolveOffer({ plan: "sat", date: saved.date })?.cents === saved.cents)
    ) {
      if (!saved.parent && session.ui_mode === "embedded_page") return formResponse(session);
      if (session.url) return Response.json({ url: session.url, parent: saved.parent });
    }
    if (action === "stopRenewal" && typeof session.subscription === "string") {
      await stripe.subscriptions.update(session.subscription, {
        cancel_at_period_end: true,
      });
      await sync(stripe, row);
      return Response.json({ url: "/plans" });
    }
    if (action === "manage" && !saved.parent && session.subscription && process.env.STRIPE_PORTAL_CONFIG) {
      const portal = await stripe.billingPortal.sessions.create({
        customer: row.customer,
        configuration: process.env.STRIPE_PORTAL_CONFIG,
        return_url: site + "/plans",
      });
      return Response.json({ url: portal.url });
    }
    return conflict();
  }
  if (action === "cancel" && row && !row.session) {
    await update(row, { state: "closed" });
    return Response.json({ url: "/plans" });
  }
  if (!offer || !salesEnabled()) return conflict();
  const parent = action === "parent";
  const price = await priceFor(stripe, offer, true);
  if (!row) {
    const { data, error } = await orders()
      .insert({
        student,
        price,
        offer: JSON.stringify({
          ...offer,
          parent,
          embedded:
            !parent && !!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim().startsWith("pk_live_"),
        }),
      })
      .select()
      .single();
    if (error) throw error;
    row = data as Row;
  }
  if (row.price !== price || JSON.parse(row.offer).parent !== parent) return conflict();
  if (!row.customer) {
    const customer = await stripe.customers.create(
      { metadata: { order: row.id } },
      { idempotencyKey: "student-order-" + row.id },
    );
    row = await update(row, { customer: customer.id });
  }
  const embedded = !parent && !!JSON.parse(row.offer).embedded;
  const session = await createOrderSession(stripe, offer, {
    customerId: row.customer,
    siteOrigin: site,
    price,
    orderId: row.id,
    parent,
    embedded,
  });
  if (
    !session.livemode ||
    (embedded ? session.ui_mode !== "embedded_page" || !session.client_secret : !session.url) ||
    session.customer !== row.customer ||
    session.amount_subtotal !== offer.cents
  )
    throw Error("Checkout mismatch");
  await update(row, { session: session.id });
  return Response.json({ url: embedded ? "/plans/checkout" : session.url, parent });
}
