"use client";
import LimitPreview from "./limit-preview";
import { daily, extraTools } from "@/lib/billing/preview";
import {
  Copy,
  Users,
  RefreshCw,
  LockKeyhole,
  Link2,
  CircleCheck,
  Clock3,
  CreditCard,
  X,
  ArrowLeft,
} from "lucide-react";
import PaymentForm from "./checkout/payment-form";
import { Comparison } from "./comparison";
import { ChevronDown, ArrowUp, Check, Minus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StudyBuddy } from "@/components/study/study-buddy";
import { ArrowRight, CalendarDays, FlaskConical } from "lucide-react";
import { Art } from "./art";
import { useGuestAuth } from "@/components/guest-auth-provider";
import StudyMenu from "@/components/cloud/StudyMenu";
import { benefits as features, type planAccess } from "@/lib/billing/access";
import type { Offer } from "@/lib/billing/offers";
import s from "./plans.module.css";

const details = {
  plus: { description: "35 solves and 100 Tutor messages a day" },
  monthly: { description: "100 solves a day · Unlimited Tutor (10/min)" },
  sat: { description: "Pro through your test date" },
};
function dateLabel(date: string) {
  return new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "long" });
}
function focusSharedLink(node: HTMLInputElement | null) {
  if (node) {
    node.focus({ preventScroll: true });
    node.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
}
const proExtras = extraTools;
function allowances(pro: boolean) {
  const cap = pro ? daily.monthly : daily.plus;
  return [
    cap.solves + " Solver questions a day",
    cap.replies === null
      ? "Unlimited Tutor messages · up to " + daily.monthly.perMinute + " per minute"
      : cap.replies + " Tutor messages a day",
    cap.advanced + " of those messages can use the advanced model each day",
  ];
}
const more = [
  "SAT Math Solver for photos and typed questions",
  "Step-by-step solutions by hand",
  "Math and English question banks",
  "Timed Math practice tests",
  "Custom practice sets",
  "Five-minute Question Rush",
  "Mistake notebook",
  "Vocabulary flashcards and quizzes",
  "Desmos walkthroughs",
  "Question hints and explanations",
  "Saved calculator tricks",
];
function glide(id: string) {
  const el = document.getElementById(id);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    block: id === "choose" ? "center" : "start",
  });
}
type Purchase = {
  embedded?: boolean;
  cents?: number;
  parent?: boolean;
  plan?: Offer["plan"];
  state: string;
  name: string;
  until?: number | null;
  date?: string;
  resumable?: boolean;
};
export default function PlanPicker({
  access,
  bands,
  offers,
  connected,
  initialLimit,
  checkout = false,
  purchase: initialPurchase,
}: {
  access: ReturnType<typeof planAccess>;
  bands: { through: number | null; cents: number }[];
  offers: Offer[];
  connected: boolean;
  checkout?: boolean;
  initialLimit?: string;
  purchase: Purchase | null;
}) {
  const router = useRouter();
  const [purchase, setPurchase] = useState(initialPurchase);
  const [link, setLink] = useState("");
  const waiting = purchase?.parent && purchase.state === "pending";
  const [copied, setCopied] = useState(false);
  const dates = offers.filter((item) => item.date);
  const [date, setDate] = useState(dates.find((o) => o.date === purchase?.date)?.date ?? dates[0]?.date);
  const [selected, setSelected] = useState<Offer["plan"]>(purchase?.plan ?? "monthly");
  const choices = offers.filter((o) => !o.date || o.date === date);
  const chosen = choices.find((o) => o.plan === selected) ?? choices[0];
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const { requireSignIn, requestSignIn } = useGuestAuth();
  async function start(action: string, offer?: Offer) {
    if (busy || requireSignIn("account", "/plans")) return;
    setBusy(offer?.plan ?? action);
    setError("");
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          selection: offer && { plan: offer.plan, date: offer.date },
          cents: offer?.cents,
        }),
      });
      if (res.status === 401) {
        requestSignIn("account", "/plans");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      if (data.clientSecret) {
        window.location.reload();
        return;
      }
      if (data.parent) {
        setCopied(false);
        setLink(data.url);
        if (offer) setPurchase({ ...offer, parent: true, state: "pending", resumable: true });
        return;
      }
      if (action === "checkout") {
        setPurchase({ ...offer!, state: "pending", resumable: true });
        router.push("/plans/checkout");
      } else window.location.assign(data.url);
    } catch {
      setError("Checkout is unavailable. Try again in a moment.");
    } finally {
      setBusy("");
    }
  }
  const states: Record<string, string> = {
    pending: "Checkout started",
    processing: "Confirming payment",
    review: "Payment needs review",
    error: "Couldn’t verify payment status",
    attention: "Check your payment method",
    paid: "Payment confirmed",
    ending: "Subscription ending",
  };
  const pending = purchase?.state === "pending" && purchase.resumable;
  const inCheckout = checkout && pending && !waiting;
  const showOrder = purchase && (purchase.state !== "pending" || purchase.resumable);
  const plan = purchase?.plan ?? chosen.plan;
  return (
    <>
      <div className={s.page} id="plans">
        <div className={s.layout}>
          {inCheckout ? (
            <header className={s.hero}>
              <a className={s.back} href="/plans">
                <ArrowLeft size={16} /> Back to plans
              </a>
              <h1>
                Review your <em>{purchase.name} plan</em>
              </h1>
              <ul>
                {[
                  ["lessons", "Every lesson", "Math, English and Desmos, all in one place."],
                  ["progress", "Personalized practice", "Use your results to decide what to work on next."],
                  ["tutor", "Proposed daily AI limits", allowances(plan !== "plus").join(" · ")],
                ].map(([kind, title, text]) => (
                  <li key={kind}>
                    <Art kind={kind as "lessons" | "progress" | "tutor"} />
                    <div>
                      <strong>{title}</strong>
                      <p>{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </header>
          ) : (
            <header className={s.hero}>
              <div className={s.flight} aria-hidden="true">
                <svg viewBox="0 0 310 154" fill="none">
                  <defs>
                    <linearGradient id="jet" x1="0" x2="1">
                      <stop stopColor="#a56eff" stopOpacity="0" />
                      <stop offset=".7" stopColor="#ff759d" />
                      <stop offset="1" stopColor="#ffc764" />
                    </linearGradient>
                  </defs>
                  <path fill="url(#jet)" d="M0 152Q78 147 166 44L213 106Q96 161 0 152Z" />
                  <path fill="#ffe88c" d="M55 146Q119 129 170 74L182 88Q129 128 55 146Z" />
                  <path fill="#ff496d" d="M89 113Q127 70 170 61L180 96Q143 73 89 113Z" />
                  {[
                    [89, 50, 10],
                    [260, 75, 12],
                    [132, 19, 5],
                    [225, 123, 6],
                    [55, 105, 4],
                    [278, 26, 4],
                  ].map(([x, y, r]) => (
                    <path
                      key={x}
                      transform={`translate(${x} ${y}) scale(${r})`}
                      fill={x % 2 ? "#ffd86b" : "#ffcbf5"}
                      d="M0-1.4Q.12-.13 1 0Q.12.13 0 1.4Q-.12.13-1 0Q-.12-.13 0-1.4"
                    />
                  ))}
                </svg>
                <StudyBuddy pose="flight" className={s.fly} />
              </div>
              <h1>
                Go further with <em>SolvePlot</em>
              </h1>
              <ul>
                <li>
                  <Art kind="lessons" />
                  <div>
                    <strong>Learn by doing</strong>
                    <p>Try Math, English and Desmos one step at a time.</p>
                  </div>
                </li>
                <li>
                  <Art kind="progress" />
                  <div>
                    <strong>Know what to practice</strong>
                    <p>Find the skills costing you points. Yes, even commas.</p>
                  </div>
                </li>
                <li>
                  <Art kind="tutor" />
                  <div>
                    <strong>Get more help with Pro</strong>
                    <p>100 advanced replies a day and unlimited standard messages at up to 10 per minute.</p>
                  </div>
                </li>
              </ul>
            </header>
          )}
          <section id="choose" tabIndex={-1} className={s.panel} data-choice={showOrder ? plan : chosen.plan}>
            {showOrder && purchase ? (
              <section className={s.receipt} aria-live="polite">
                <div className={s.kicker}>
                  {waiting ? (
                    <Users />
                  ) : inCheckout ? (
                    <LockKeyhole />
                  ) : pending ? (
                    <Clock3 />
                  ) : purchase.state === "paid" ? (
                    <CircleCheck />
                  ) : (
                    <CreditCard />
                  )}
                  {waiting ? "Parent checkout" : inCheckout ? "Secure checkout" : states[purchase.state]}
                </div>
                <h2>
                  {waiting
                    ? "Send a payment link"
                    : inCheckout
                      ? purchase.embedded
                        ? "Payment details"
                        : "Order summary"
                      : pending
                        ? "Pick up where you left off"
                        : purchase.name}
                </h2>
                {purchase.plan && !(inCheckout && purchase.embedded) && (
                  <div className={s.order}>
                    <Art kind={purchase.plan} />
                    <div>
                      <strong>SolvePlot {purchase.name}</strong>
                      <p>
                        {purchase.date
                          ? "Through " + dateLabel(purchase.date) + " · Eastern time"
                          : purchase.state === "ending"
                            ? "Renewal stopped"
                            : "Monthly subscription"}
                      </p>
                    </div>
                    {purchase.cents != null && <b>${(purchase.cents / 100).toFixed(2)}</b>}
                  </div>
                )}
                {pending && (
                  <p>
                    {purchase.date
                      ? "One payment. Your pass ends after " + dateLabel(purchase.date) + " (Eastern time)."
                      : "Renews each month until canceled."}
                  </p>
                )}
                {purchase.until && !purchase.date && (
                  <p>
                    Paid through{" "}
                    {new Date(purchase.until * 1000).toLocaleDateString("en-US", {
                      timeZone: "America/New_York",
                      dateStyle: "long",
                    })}
                    .
                  </p>
                )}
                {access.plan !== "free" && (
                  <p>
                    {access.included.reviewTools
                      ? "Pro tools, lessons, analysis and advanced planning"
                      : "All lessons, analysis and advanced planning"}{" "}
                    are included.
                  </p>
                )}
                {waiting && (
                  <div className={s.instructions}>
                    <strong>
                      <Link2 size={18} /> One private link, good for up to 24 hours
                    </strong>
                    <p>
                      Send it to a parent. They can pay on Stripe without your login. The plan goes on your
                      account.
                    </p>
                    {link && (
                      <input
                        ref={focusSharedLink}
                        aria-label="Parent checkout link"
                        readOnly
                        value={link}
                        onFocus={(event) => event.target.select()}
                      />
                    )}
                  </div>
                )}
                {pending && !waiting && !inCheckout && (
                  <p>Your checkout is still open. Resume it or cancel to choose another plan.</p>
                )}
                {inCheckout && !purchase.embedded && (
                  <div className={s.total}>
                    <strong>Due today</strong>
                    <b>${((purchase.cents ?? 0) / 100).toFixed(2)}</b>
                  </div>
                )}
                {inCheckout && purchase.embedded ? (
                  <PaymentForm />
                ) : (
                  pending &&
                  (waiting && link ? (
                    <button
                      className={s.cta}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(link);
                          setCopied(true);
                        } catch {
                          setError("Select the link and copy it manually.");
                        }
                      }}
                    >
                      {copied ? <Check size={18} /> : <Copy size={18} />}
                      {copied ? "Link copied" : "Copy payment link"}
                    </button>
                  ) : (
                    <button
                      className={s.cta}
                      disabled={!!busy}
                      onClick={() => {
                        if (!waiting && !inCheckout) router.push("/plans/checkout");
                        else void start("resume");
                      }}
                    >
                      {busy === "resume"
                        ? "Opening…"
                        : waiting
                          ? "Show parent link"
                          : inCheckout
                            ? "Continue to Stripe"
                            : "Resume checkout"}
                      <ArrowRight size={18} />
                    </button>
                  ))
                )}
                {waiting && <p>After they pay, refresh to confirm your plan.</p>}
                <div className={s.actions}>
                  {!inCheckout && (
                    <button disabled={!!busy} onClick={() => window.location.reload()}>
                      <RefreshCw size={15} /> Refresh status
                    </button>
                  )}
                  {pending && (
                    <button disabled={!!busy} onClick={() => start("cancel")}>
                      <X size={15} />
                      {busy === "cancel" ? "Canceling…" : waiting ? "Revoke link" : "Cancel checkout"}
                    </button>
                  )}
                  {purchase.parent && !purchase.date && ["paid", "attention"].includes(purchase.state) && (
                    <button
                      disabled={!!busy}
                      onClick={() => {
                        if (confirm("Stop renewal at the end of this billing period?"))
                          void start("stopRenewal");
                      }}
                    >
                      Stop renewal
                    </button>
                  )}
                  {!purchase.parent &&
                    !purchase.date &&
                    ["paid", "attention", "ending"].includes(purchase.state) && (
                      <button disabled={!!busy} onClick={() => start("manage")}>
                        Manage subscription
                      </button>
                    )}
                </div>
              </section>
            ) : (
              <>
                <h2>Choose your plan</h2>
                <div className={s.grid} role="group" aria-label="Plans">
                  {choices.map((o) => {
                    const { description } = details[o.plan];
                    return (
                      <button
                        className={s.option}
                        disabled={!!busy || waiting}
                        key={o.plan}
                        data-plan={o.plan}
                        aria-pressed={chosen === o}
                        onClick={() => setSelected(o.plan)}
                      >
                        <Art kind={o.plan} />
                        <span>
                          <strong>{o.name}</strong>{" "}
                          {o.comparison && <small>{o.comparison.percent}% off</small>}
                          <span>{description}</span>
                        </span>
                        <span className={s.price}>
                          {o.comparison && <s>${(o.comparison.cents / 100).toFixed(2)}</s>}{" "}
                          <b>${(o.cents / 100).toFixed(2)}</b>
                          <span>{o.date ? "one time" : "per month"}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {chosen.date && !waiting && (
                  <StudyMenu
                    label="SAT date"
                    icon={<CalendarDays size={18} />}
                    displayLabel={dateLabel(chosen.date)}
                    value={chosen.date}
                    onSelect={setDate}
                    options={dates.map((o) => ({
                      value: o.date!,
                      icon: CalendarDays,
                      label: dateLabel(o.date!) + " · $" + (o.cents / 100).toFixed(2),
                    }))}
                  />
                )}
                <div className={s.total}>
                  <strong>Total due today</strong>
                  <b>${(chosen.cents / 100).toFixed(2)}</b>
                </div>
                <p>
                  {chosen.date
                    ? "Through " + dateLabel(chosen.date) + " (Eastern time). No renewal."
                    : "Renews monthly until canceled."}
                </p>
                <button
                  className={s.cta}
                  disabled={
                    !connected ||
                    !!busy ||
                    (!!purchase && (purchase.state !== "pending" || !!purchase.resumable))
                  }
                  onClick={() => start("checkout", chosen)}
                >
                  {access.plan === chosen.plan ? "Current plan" : busy ? "Opening…" : "Choose " + chosen.name}{" "}
                  <ArrowRight size={18} />
                </button>
                {!purchase && (
                  <button
                    className={s.parent}
                    disabled={!connected || !!busy}
                    onClick={() => start("parent", chosen)}
                  >
                    <Users size={18} /> Ask a parent to pay
                  </button>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className={s.notice}>
              <FlaskConical size={18} />
              <p>
                <strong>Test mode</strong> · All features stay free.{" "}
                {connected ? "Use Stripe test cards only." : "Stripe sandbox is disconnected."}{" "}
                {!showOrder && "Crossed-out prices are preview comparisons."}
              </p>
            </div>
            {!checkout && (
              <a
                className={s.jump}
                href="#benefits"
                onClick={(e) => {
                  e.preventDefault();
                  glide("benefits");
                }}
              >
                Compare benefits <ChevronDown size={17} />
              </a>
            )}
          </section>
        </div>
      </div>
      {!checkout && (
        <div className={s.lower}>
          <section id="benefits" tabIndex={-1} className={s.benefits}>
            <h2>
              What’s in <em>each plan?</em>
            </h2>
            <p>
              Proposed Free plan · {daily.free.solves} solve and {daily.free.replies} Tutor replies a day,
              plus one lesson per section. All features stay open during testing. These limits are a preview.
            </p>
            <LimitPreview
              initial={initialLimit}
              onUpgrade={(plan) => {
                if (!showOrder) setSelected(plan);
                glide("choose");
              }}
            />
            <div className={s.cards}>
              {choices.map((o) => (
                <article key={o.plan} data-choice={o.plan}>
                  <h3>
                    <Art kind={o.plan} />
                    {o.name}
                  </h3>
                  <p>
                    <b>${(o.cents / 100).toFixed(2)}</b> {o.date ? "once" : "per month"}
                  </p>
                  <p>{o.date ? "Through " + dateLabel(o.date) : "Cancel anytime"}</p>
                  <button
                    onClick={() => {
                      if (!showOrder) setSelected(o.plan);
                      glide("choose");
                    }}
                  >
                    {showOrder ? "View billing" : "Select " + o.name} <ArrowUp size={16} />
                  </button>
                  <div className={s.highlight}>
                    {o.plan === "plus"
                      ? "Core study tools"
                      : o.date
                        ? "All Pro benefits until your SAT"
                        : "Everything in Plus, with more AI help"}
                  </div>
                  <ul>
                    {[
                      ...allowances(o.plan !== "plus"),
                      ...(o.plan === "plus" ? [] : proExtras),
                      ...features.plus,
                      ...more,
                      ...(o.plan === "plus" ? proExtras : []),
                    ].map((item) => {
                      const included = o.plan !== "plus" || !proExtras.includes(item);
                      return (
                        <li key={item} data-included={included}>
                          {included ? <Check aria-label="Included" /> : <Minus aria-label="Not included" />}
                          {item}
                        </li>
                      );
                    })}
                  </ul>
                  {o.date && (
                    <a
                      href="#pass-rates"
                      onClick={(e) => {
                        e.preventDefault();
                        glide("pass-rates");
                      }}
                    >
                      See all pass prices
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
          <Comparison />

          <section id="pass-rates" tabIndex={-1} className={s.rates}>
            <div>
              <Art kind="sat" />
              <h2>SAT pass prices</h2>
              <p>
                Pay once for Pro through test day. No surprise reunion with your bill next month. Prices use
                calendar days in Eastern time. Sales close when test day begins.
              </p>
              <a
                href="#choose"
                onClick={(e) => {
                  e.preventDefault();
                  if (!showOrder) setSelected("sat");
                  glide("choose");
                }}
              >
                {showOrder ? "View billing" : "Choose a test date"} <ArrowUp size={16} />
              </a>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Days until your SAT</th>
                  <th>One-time price</th>
                </tr>
              </thead>
              <tbody>
                {bands.map(({ through, cents }, i) => {
                  const from = (bands[i - 1]?.through ?? 0) + 1;
                  return (
                    <tr key={from}>
                      <td>{through ? from + "–" + through : from + "+"} days</td>
                      <td>${(cents / 100).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
