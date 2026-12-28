"use client";
import PlanReveal from "./plan-reveal";
import PlanMatrix from "./plan-matrix";
import LimitPreview from "./limit-preview";
import { daily } from "@/lib/billing/preview";
import { Copy, Users, RefreshCw, Link2, CircleCheck, Clock3, CreditCard, X } from "lucide-react";
import { Flight } from "./flight";
import { Comparison } from "./comparison";
import { ChevronDown, ArrowUp, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StudyBuddy } from "@/components/study/study-buddy";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Art } from "./art";
import { useGuestAuth } from "@/components/guest-auth-provider";
import StudyMenu from "@/components/cloud/StudyMenu";
import { type planAccess } from "@/lib/billing/access";
import type { Offer } from "@/lib/billing/offers";
import s from "./plans.module.css";

const details = {
  plus: { description: "35 solves and 100 Tutor messages a day" },
  monthly: { description: "100 solves a day and unlimited Tutor messages" },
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

function allowances(pro: boolean) {
  const cap = pro ? daily.monthly : daily.plus;
  return [
    cap.solves + " Solver questions a day",
    cap.replies === null
      ? "Unlimited Tutor messages"
      : cap.replies + " Tutor messages a day",
    cap.advanced + " of those messages can use the advanced model each day",
  ];
}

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
  grant,
  purchase: initialPurchase,
}: {
  access: ReturnType<typeof planAccess>;
  bands: { through: number | null; cents: number }[];
  offers: Offer[];
  connected: boolean;
  initialLimit?: string;
  grant?: import("@/lib/billing/grants").Grant | null;
  purchase: Purchase | null;
}) {
  const router = useRouter();
  const [purchase, setPurchase] = useState(initialPurchase);
  const [link, setLink] = useState("");
  const waiting = purchase?.parent && purchase.state === "pending";
  useEffect(() => {
    if (!waiting && purchase?.state !== "processing") return;
    let delay = 15_000;
    let lastRead = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let busy = false;
    const abort = new AbortController();
    function schedule() {
      clearTimeout(timer);
      if (!abort.signal.aborted && !document.hidden && navigator.onLine !== false)
        timer = setTimeout(refresh, delay);
    }
    async function refresh() {
      if (document.hidden || busy || abort.signal.aborted || navigator.onLine === false) return;
      lastRead = Date.now();
      busy = true;
      try {
        const response = await fetch("/api/billing/entitlements", {
          cache: "no-store",
          signal: abort.signal,
        });
        if (response.ok && (await response.json()).state !== purchase?.state) window.location.reload();
      } catch {
        /* Keep manual refresh available when offline. */
      } finally {
        busy = false;
        // A parent may leave the link open for hours before paying.
        delay = Math.min(delay * 2, waiting ? 120_000 : 60_000);
        schedule();
      }
    }
    function resume() {
      if (Date.now() - lastRead >= 10_000 && !document.hidden) void refresh();
      else schedule();
    }
    schedule();
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      abort.abort();
    };
  }, [waiting, purchase?.state]);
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
    setBusy(action);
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
        router.push("/plans/checkout");
        return;
      }
      if (data.parent) {
        setCopied(false);
        setLink(data.url);
        if (offer) setPurchase({ ...offer, parent: true, state: "pending", resumable: true });
        return;
      }
      if (action === "checkout" && data.url === "/plans/checkout") {
        setPurchase({ ...offer!, state: "pending", resumable: true, embedded: true });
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

  const showOrder = purchase && (purchase.state !== "pending" || purchase.resumable);
  const plan = purchase?.plan ?? chosen.plan;
  return (
    <>
      <PlanReveal />
      <div className={s.page} id="plans">
        <div className={s.layout}>
          <header className={s.hero}>
            <Flight />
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
                  <p>Get unlimited standard Tutor messages and 100 advanced replies a day.</p>
                </div>
              </li>
            </ul>
          </header>
          <section id="choose" tabIndex={-1} className={s.panel} data-choice={showOrder ? plan : chosen.plan}>
            {grant && <div className={s.notice}>
              <Art kind={grant.plan} />
              <p>Complimentary {grant.plan === "sat" ? "SAT Pass" : grant.plan === "monthly" ? "Pro" : "Plus"} {grant.date ? "through "+dateLabel(grant.date) : "with no expiration"}. {purchase ? "Your billing stays separate." : "No payment required."}</p>
            </div>}
            {showOrder && purchase ? (
              <section className={s.receipt} aria-live="polite">
                {purchase.state === "paid" && <StudyBuddy pose="celebrate" className={s.confirmed} />}
                <div className={s.kicker}>
                  {waiting ? (
                    <Users />
                  ) : pending ? (
                    <Clock3 />
                  ) : purchase.state === "paid" ? (
                    <CircleCheck />
                  ) : (
                    <CreditCard />
                  )}
                  {waiting ? "Parent checkout" : states[purchase.state]}
                </div>
                <h2>
                  {waiting
                    ? "Send a payment link"
                    : pending
                      ? "Pick up where you left off"
                      : purchase.state === "paid"
                        ? purchase.parent
                          ? "Your parent paid for " + purchase.name
                          : "Welcome to " + purchase.name
                        : purchase.name}
                </h2>
                {purchase.plan && (
                  <div className={s.order}>
                    <Art kind={purchase.plan} />
                    <div>
                      <strong>SolvePlot {purchase.name}</strong>
                      <p>
                        {purchase.date
                          ? "Through " + dateLabel(purchase.date) + " (Eastern time)"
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
                {pending && !waiting && (
                  <p>Your checkout is still open. Resume it or cancel to choose another plan.</p>
                )}
                {pending &&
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
                        if (!waiting && purchase.embedded) router.push("/plans/checkout");
                        else void start("resume");
                      }}
                    >
                      {busy === "resume" ? "Opening…" : waiting ? "Show parent link" : "Resume checkout"}
                      <ArrowRight size={18} />
                    </button>
                  ))}
                {waiting && <p>We’ll check for payment automatically while this page is open.</p>}
                <div className={s.actions}>
                  <button disabled={!!busy} onClick={() => window.location.reload()}>
                    <RefreshCw size={15} /> Refresh status
                  </button>
                  {pending && (
                    <button disabled={!!busy} onClick={() => start("cancel")}>
                      <X size={15} />
                      {busy === "cancel" ? "Canceling…" : waiting ? "Revoke link" : "Cancel checkout"}
                    </button>
                  )}
                  {(purchase.parent || process.env.NODE_ENV === "production") &&
                    !purchase.date &&
                    ["paid", "attention"].includes(purchase.state) && (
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
                  {process.env.NODE_ENV === "development" &&
                    !purchase.parent &&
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
                          <span>{description}</span>
                        </span>
                        <span className={s.price}>
                          <b>${(o.cents / 100).toFixed(2)}</b>
                          <span>{o.date ? "once" : "per month"}</span>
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
                      label: dateLabel(o.date!) + " for $" + (o.cents / 100).toFixed(2),
                    }))}
                  />
                )}
                <div className={s.total}>
                  <strong>Price before tax</strong>
                  <b>${(chosen.cents / 100).toFixed(2)}</b>
                </div>
                <p>
                  {chosen.date
                    ? "Through " + dateLabel(chosen.date) + " (Eastern time). No renewal."
                    : "Renews monthly until canceled. Stripe shows any applicable tax before you pay."}
                </p>
                <button
                  className={s.cta}
                  disabled={
                    access.plan === chosen.plan || !connected ||
                    !!busy ||
                    (!!purchase && (purchase.state !== "pending" || !!purchase.resumable))
                  }
                  onClick={() => start("checkout", chosen)}
                >
                  {access.plan === chosen.plan ? "Current plan" : busy === "checkout" ? "Opening…" : "Choose " + chosen.name}{" "}
                  <ArrowRight size={18} />
                </button>
                {!purchase && (
                  <button
                    className={s.parent}
                    disabled={access.plan === chosen.plan || !connected || !!busy}
                    onClick={() => start("parent", chosen)}
                  >
                    <Users size={18} /> {busy === "parent" ? "Creating link…" : "Ask a parent to pay"}
                  </button>
                )}
              </>
            )}
            {!connected && !showOrder && <p role="status">Checkout is temporarily unavailable.</p>}
            {error && <p role="alert">{error}</p>}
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
          </section>
        </div>
      </div>
      <div className={s.lower}>
        <section id="benefits" tabIndex={-1} className={s.benefits}>
          <h2>
            What’s in <em>each plan?</em>
          </h2>
          <p>
            Every plan includes both question banks, the study planner, vocabulary flashcards and quizzes,
            hints and worked solutions. Try the first lesson in each subject, the first Math test and
            the first cheat sheet for free.
          </p>
          {process.env.NODE_ENV === "development" && initialLimit && (
            <LimitPreview
              initial={initialLimit}
              onUpgrade={(plan) => {
                if (!showOrder) setSelected(plan);
                glide("choose");
              }}
            />
          )}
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
                    ...(o.plan === "plus"
                      ? [
                          "All lessons and three final tests",
                          "All four Math tests and Question Rush",
                          "Practice analysis, adaptive review and mistake notebook",
                          "Custom vocabulary sets",
                        ]
                      : [
                          "All Plus lessons, tests and review tools",
                          "Custom practice, Challenge bank and adaptive practice",
                          "Remix and scheduled retries",
                          "All cheat sheets, personal flashcards and spaced review",
                        ]),
                  ].map((item) => (
                    <li key={item}>
                      <Check aria-label="Included" />
                      {item}
                    </li>
                  ))}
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
        <section>
          <h2>
            Compare <em>all four plans</em>
          </h2>
          <p>
            The SAT pass includes every Pro feature through your test date. Pay once and it ends
            automatically.
          </p>
          <PlanMatrix />
          <p>
            Daily limits count the last 24 hours. Advanced replies count toward your Tutor total.
          </p>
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
                <th>Pass price</th>
              </tr>
            </thead>
            <tbody>
              {bands.map(({ through, cents }, i) => {
                const from = (bands[i - 1]?.through ?? 0) + 1;
                return (
                  <tr key={from}>
                    <td>{through ? from + " to " + through : from + "+"} days</td>
                    <td>${(cents / 100).toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
