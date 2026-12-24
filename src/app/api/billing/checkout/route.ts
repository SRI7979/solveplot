import { liveStripe, site, liveCheckout } from "@/lib/billing/live";
import { getCurrentUser } from "@/lib/auth";
import { resolveOffer } from "@/lib/billing/offers";
import {
  sandbox,
  openLedger,
  origin,
  current,
  reconcile,
  portalFor,
  ensureCustomer,
  startSession,
} from "@/lib/billing/sandbox";
import { z } from "zod";

const action = z.union([
  z.strictObject({
    action: z.enum(["manage", "cancel", "resume", "stopRenewal"]),
  }),
  z.strictObject({
    action: z.enum(["checkout", "parent"]),
    selection: z.unknown(),
    cents: z.number().int(),
  }),
]);
function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
export async function POST(request: Request) {
  const live = liveStripe();
  const expected = live ? site : origin;
  if (
    request.headers.get("origin") !== expected ||
    new URL(request.url).origin !== expected ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Invalid request.", 403);
  const stripe = sandbox();
  if (!stripe && !live) return error("Test payments are not connected.", 503);
  const user = await getCurrentUser();
  if (!user) return error("Sign in to continue.", 401);
  const parsed = action.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Invalid request.", 400);
  const data = parsed.data;
  const offer = "selection" in data ? resolveOffer(data.selection) : null;
  if ("selection" in data && (!offer || offer.cents !== data.cents))
    return error("Prices changed. Refresh this page.", 409);
  if (live) {
    try {
      return await liveCheckout(live, user.id, data.action, offer ?? undefined);
    } catch {
      return error(
        "Could not verify your purchase. Refresh Plans before retrying.",
        503,
      );
    }
  }
  if (!stripe) return error("Unavailable", 503);
  const db = openLedger();
  try {
    const customer = await ensureCustomer(stripe, db, user.id);
    const existing = current(db, customer);
    const order = existing && (await reconcile(stripe, db, existing));
    const parent = order && JSON.parse(order.offer).parent;
    if (
      data.action === "stopRenewal" &&
      parent &&
      order?.session &&
      ["paid", "attention"].includes(order.state)
    ) {
      const session = await stripe.checkout.sessions.retrieve(order.session);
      if (
        typeof session.subscription === "string" &&
        session.customer === JSON.parse(order.offer).payer
      ) {
        await stripe.subscriptions.update(session.subscription, {
          cancel_at_period_end: true,
        });
        return Response.json({ url: "/plans" });
      }
    }
    if (
      !parent &&
      data.action === "manage" &&
      order &&
      !JSON.parse(order.offer).date &&
      ["paid", "ending", "attention"].includes(order.state)
    ) {
      const portal = await portalFor(stripe, customer);
      return Response.json({ url: portal.url });
    }
    if (order?.state === "pending" && order.session) {
      if (data.action === "cancel") {
        await stripe.checkout.sessions.expire(order.session);
        await reconcile(stripe, db, order);
        return Response.json({ url: "/plans" });
      }
      if (data.action === "resume") {
        const session = await stripe.checkout.sessions.retrieve(order.session);
        if (
          session.status === "open" &&
          !session.livemode &&
          (!session.metadata?.sat_date ||
            resolveOffer({ plan: "sat", date: session.metadata.sat_date })
              ?.cents === session.amount_total)
        ) {
          if (
            !parent &&
            session.ui_mode === "embedded_page" &&
            session.client_secret
          )
            return Response.json(
              { clientSecret: session.client_secret },
              { headers: { "Cache-Control": "no-store" } },
            );
          if (session.url) return Response.json({ url: session.url, parent });
        }
      }
    }
    if (offer && !order?.session) {
      const url = await startSession(
        stripe,
        db,
        customer,
        offer,
        data.action === "parent",
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim().startsWith(
          "pk_test_",
        ),
      );
      if (url) return Response.json({ url, parent: data.action === "parent" });
    }
    return error(
      "Review your existing plan or finish the pending checkout first.",
      409,
    );
  } catch {
    return error(
      "Couldn’t reach Stripe. Refresh your plan and try again.",
      502,
    );
  } finally {
    db.close();
  }
}
