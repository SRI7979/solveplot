import type Stripe from "stripe";
import { formResponse, styleCheckout } from "@/lib/billing/checkout-style";
import { resolveOffer } from "@/lib/billing/offers";
import { origin, priceFor, sandbox } from "@/lib/billing/sandbox";

// Local design review only. Never bind a preview to a student, order or live key.
export async function POST(request: Request) {
  const stripe = sandbox();
  if (
    !stripe ||
    request.headers.get("origin") !== origin ||
    new URL(request.url).origin !== origin ||
    request.headers.get("host") !== "localhost:4319" ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 404 });
  const offer = resolveOffer(await request.json().catch(() => null));
  if (!offer) return new Response(null, { status: 400 });
  try {
    const price = await priceFor(stripe, offer);
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: offer.date ? "payment" : "subscription",
      line_items: [{ price, quantity: 1 }],
      success_url: origin + "/plans",
      metadata: { plan: offer.plan, preview: "true", ...(offer.date ? { sat_date: offer.date } : {}) },
      expires_at: Math.floor(Date.now() / 1000) + 1900,
    };
    styleCheckout(params, offer.plan, true);
    const session = await stripe.checkout.sessions.create(params);
    if (session.livemode) throw Error();
    return formResponse(session);
  } catch {
    return new Response(null, { status: 503 });
  }
}
