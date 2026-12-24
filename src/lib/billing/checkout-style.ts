import type Stripe from "stripe";
import type { Offer } from "./offers";

export const accents = { plus: "#84d5ff", monthly: "#ffcf63", sat: "#6bf0c9" } as const;

// Keep the parent link portable. Student checkout lives on SolvePlot, with
// Stripe owning every payment field, wallet and confirmation button.
export function styleCheckout(
  params: Stripe.Checkout.SessionCreateParams,
  plan: Offer["plan"],
  embedded: boolean,
) {
  params.branding_settings = {
    display_name: "SolvePlot",
    background_color: "#101b35",
    button_color: accents[plan],
    border_style: "pill",
    font_family: "inter",
  };
  if (embedded) {
    params.ui_mode = "embedded_page";
    params.return_url = params.success_url;
    delete params.success_url;
    delete params.cancel_url;
  }
}

// Only count a reduction Stripe actually applied to this subscription.
export function checkoutDiscount(session: Stripe.Checkout.Session) {
  const subtotal = session.amount_subtotal;
  const reduction = session.total_details?.amount_discount ?? 0;
  return session.mode === "subscription" &&
    (session.metadata?.plan === "monthly" || session.metadata?.plan === "plus") &&
    subtotal &&
    reduction > 0 &&
    reduction < subtotal
    ? reduction
    : 0;
}

// Called after checking ownership, Stripe mode, and the order's current price.
export function formResponse(session: Stripe.Checkout.Session) {
  if (
    session.status !== "open" ||
    !session.client_secret ||
    session.ui_mode !== "embedded_page" ||
    session.currency !== "usd"
  )
    throw Error("Inactive checkout");
  const subtotal = session.amount_subtotal;
  const discount = checkoutDiscount(session);
  return Response.json(
    {
      clientSecret: session.client_secret,
      plan: session.metadata?.plan,
      date: session.metadata?.sat_date,
      subtotal,
      discount,
    },
    { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
  );
}
