"use client";
import { useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import s from "../plans.module.css";

export default function PaymentForm() {
  const target = useRef<HTMLDivElement>(null);
  const [state, setState] = useState("loading");
  useEffect(() => {
    let disposed = false;
    let form: StripeEmbeddedCheckout | undefined;
    async function mount() {
      const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim();
      if (!key?.startsWith("pk_test_")) throw Error();
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resume" }),
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      const { clientSecret } = await response.json();
      if (disposed) return;
      if (!clientSecret) throw Error();
      const { loadStripe } = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(key);
      if (disposed) return;
      if (!stripe) throw Error();
      form = await stripe.createEmbeddedCheckoutPage({ clientSecret });
      if (disposed || !target.current) {
        form.destroy();
        return;
      }
      form.mount(target.current);
      setState("ready");
    }
    mount().catch(() => {
      if (!disposed) setState("error");
    });
    return () => {
      disposed = true;
      form?.destroy();
    };
  }, []);
  return (
    <div className={s.payment}>
      {state === "loading" && <p role="status">Loading secure payment form…</p>}
      {state === "error" && (
        <p role="alert">
          We couldn’t open this checkout. <a href="/plans">Check your plan or try again</a>.
        </p>
      )}
      <div ref={target} />
    </div>
  );
}
