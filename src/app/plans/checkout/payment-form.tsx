"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { ChevronDown, Clock3, RotateCw, BadgeCheck } from "lucide-react";
import { CheckoutNav, PaymentSkeleton } from "./checkout-shell";
import { accents } from "@/lib/billing/checkout-style";
import type { Offer } from "@/lib/billing/offers";
import { daily } from "@/lib/billing/preview";
import { Flight } from "../flight";
import { Art } from "../art";
import s from "./checkout.module.css";

const dollars = (cents: number) => "$" + (cents / 100).toFixed(2);
const title = {
  plus: ["Level up with", "SolvePlot Plus"],
  monthly: ["Aim higher with", "SolvePlot Pro"],
  sat: ["Get Pro through", "test day"],
};
function BenefitList({ plan }: { plan: Offer["plan"] }) {
  const plus = plan === "plus";
  const limits = plus ? daily.plus : daily.monthly;
  return (
    <ul className={s.features}>
      <li>
        <Art kind="tutor" />
        {limits.replies ? limits.replies + " Tutor messages a day" : "Unlimited Tutor messages"}
      </li>
      <li>
        <Art kind="plus" />
        {limits.solves} solves a day with full explanations
      </li>
      <li>
        <Art kind="lessons" />
        {plus ? "Every Math, English and Desmos lesson" : "All lessons and printable cheat sheets"}
      </li>
      <li>
        <Art kind="progress" />
        {plus ? "Practice analysis and adaptive review" : "Custom practice and the Challenge Bank"}
      </li>
    </ul>
  );
}

function Benefits({ plan }: { plan: Offer["plan"] }) {
  return (
    <section className={s.benefits}>
      <div className={s.art}>
        <Flight />
      </div>
      <h1>
        {title[plan][0]} <span>{title[plan][1]}</span>
      </h1>
      <BenefitList plan={plan} />
    </section>
  );
}

function OrderSummary({ offer, discount: saved }: { offer: Offer; discount: number }) {
  const date =
    offer.date && new Date(offer.date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
  const list = offer.cents;
  const price = dollars(list - saved);
  const percent = (100 * saved) / list;
  return (
    <header className={s.summary}>
      <h2>
        <Art kind={offer.plan} />
        {date ? "SAT Pass" : offer.name} checkout
      </h2>
      <div className={s.row}>
        {saved > 0 && (
          <span className={s.deal}>
            <BadgeCheck size={16} strokeWidth={2.4} />
            {Number.isInteger(percent) ? percent + "%" : dollars(saved)} discount applied
          </span>
        )}
        {!date && !saved && <span className={s.term}>Monthly · Cancel anytime</span>}
        {date && (
          <span className={s.expiry}>
            <Clock3 size={15} />
            Through {date}
          </span>
        )}
        <details className={s.details}>
          <summary>
            View details <ChevronDown size={16} />
          </summary>
          <div className={s.receipt}>
            {saved > 0 && (
              <>
                <div>
                  <span>Monthly subscription</span>
                  <span>{dollars(list)}</span>
                </div>
                <div className={s.savings}>
                  <span>You save</span>
                  <span>{dollars(saved)}</span>
                </div>
              </>
            )}
            <div>
              <b>Price before tax</b>
              <b>{price}</b>
            </div>
            <p>
              {date
                ? "Pro access ends at the end of test day, Eastern time. No automatic renewal."
                : "Renews monthly until canceled. You can cancel from Plans."}{" "}
              Stripe shows any applicable tax before you pay.
            </p>
            <BenefitList plan={offer.plan} />
          </div>
        </details>
      </div>
    </header>
  );
}

export default function PaymentForm({
  offer,
  test,
  preview = false,
}: {
  offer: Offer;
  test: boolean;
  preview?: boolean;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [state, setState] = useState("loading");
  const [discount, setDiscount] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const { plan, date, cents } = offer;
  useEffect(() => {
    let disposed = false;
    let form: StripeEmbeddedCheckout | undefined;
    const controller = new AbortController();
    let observer: ResizeObserver | undefined;
    let fallback: number | undefined;
    let shown = false;
    function finishLoading() {
      window.clearTimeout(timeout);
      window.clearTimeout(fallback);
      observer?.disconnect();
    }
    function fail() {
      if (disposed || shown) return;
      disposed = true;
      finishLoading();
      controller.abort();
      form?.destroy();
      form = undefined;
      setState("error");
    }
    function reveal() {
      if (disposed || shown) return;
      shown = true;
      finishLoading();
      setState("ready");
    }
    const timeout = window.setTimeout(fail, 25000);
    async function mount() {
      const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim();
      if (!key?.startsWith(test ? "pk_test_" : "pk_live_")) throw Error();
      const response = await fetch(preview ? "/api/billing/checkout/preview" : "/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview ? { plan, date } : { action: "resume" }),
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (disposed) return;
      if (!result.clientSecret || result.plan !== plan || result.date !== date || result.subtotal !== cents)
        throw Error();
      setDiscount(result.discount);
      const { loadStripe } = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(key);
      if (disposed) return;
      if (!stripe) throw Error();
      form = await stripe.createEmbeddedCheckoutPage({
        clientSecret: result.clientSecret,
        onAnalyticsEvent(event) {
          if (event.eventType === "checkoutRendered") reveal();
        },
      });
      if (disposed || !target.current) {
        form.destroy();
        form = undefined;
        return;
      }
      // If analytics are blocked, wait for Stripe to size the mounted form.
      if (!shown) {
        observer = new ResizeObserver(([entry]) => {
          if (entry.contentRect.height > 300 && fallback === undefined)
            fallback = window.setTimeout(reveal, 900);
        });
        observer.observe(target.current);
      }
      form.mount(target.current);
    }
    const timer = window.setTimeout(() => mount().catch(fail), 0);
    return () => {
      disposed = true;
      finishLoading();
      window.clearTimeout(timer);
      controller.abort();
      form?.destroy();
    };
  }, [test, preview, plan, date, cents, attempt]);
  return (
    <main className={s.page} style={{ "--tint": accents[plan] } as CSSProperties}>
      <CheckoutNav />
      <div className={s.layout}>
        <Benefits plan={plan} />
        <section aria-label="Checkout" className={s.card}>
          <OrderSummary offer={offer} discount={discount} />
          <div className={s.payment} aria-busy={state === "loading"}>
            {state === "loading" && <PaymentSkeleton />}
            {state === "error" && (
              <div role="alert" className={s.error}>
                <b>We couldn’t open this checkout.</b>
                <p>Try again or go back to Plans to check your order.</p>
                <button
                  onClick={() => {
                    setState("loading");
                    setDiscount(0);
                    setAttempt((a) => a + 1);
                  }}
                >
                  <RotateCw size={16} />
                  Try again
                </button>
              </div>
            )}
            <div
              ref={target}
              className={state === "ready" ? s.ready : s.mounting}
              inert={state !== "ready"}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
