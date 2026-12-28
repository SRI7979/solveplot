"use client";
import type { accountEntitlements } from "@/lib/billing/account";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronRight,
  FlaskConical,
  Check,
  Clock3,
  Calculator,
  MessagesSquare,
  Sparkles,
  ReceiptText,
  RotateCcw,
  CalendarDays,
  Users,
  Plus,
  GraduationCap,
} from "lucide-react";
import { saveSample, useSample } from "@/components/plan-simulation";
import { StudyBuddy } from "@/components/study/study-buddy";
import { change, advance, record, names, type Sample, type Tier } from "@/lib/billing/simulation";
import type { Offer } from "@/lib/billing/offers";
import { extraTools } from "@/lib/billing/preview";
import { benefits } from "@/lib/billing/access";
import { Art } from "@/app/plans/art";
import LimitPreview from "@/app/plans/limit-preview";
import s from "./subscription.module.css";
const date = (at: number) => new Date(at).toLocaleDateString("en-US", { dateStyle: "medium" });
const money = (cents: number) => "$" + (cents / 100).toFixed(2);
const tiers = ["free", "plus", "monthly", "sat"] as const;
const metrics = [
  ["solves", "Solver", Calculator],
  ["replies", "Tutor", MessagesSquare],
  ["advanced", "Advanced", Sparkles],
] as const;
const actions = {
  plus: "Switch to Plus",
  monthly: "Upgrade to Pro",
  stop: "Cancel subscription",
  resume: "Keep current plan",
  cycle: "Advance to next period",
  parent: "Simulate parent payment",
  paid: "Simulate payment",
  clear: "Reset preview",
};
type Action = keyof typeof actions;
export default function Subscription({
  offers,
  invoices,
  verified,
}: {
  verified?: Awaited<ReturnType<typeof accountEntitlements>>;
  offers: Offer[];
  invoices?: { at: number; cents: number; parent: boolean }[] | null;
}) {
  const { state, enabled, cap, used, now } = useSample();
  const { plan, until, next } = state;
  const free = plan === "free",
    pass = plan === "sat",
    pro = pass || plan === "monthly";
  const passes = offers.filter((o) => o.date);
  const [selected, setSelected] = useState<string>();
  const test = passes.find((o) => o.date === (selected ?? state.date)) ?? passes[0];
  const offerFor = (tier: Tier) => (tier === "sat" ? test : offers.find((o) => o.plan === tier));
  const [action, setAction] = useState<Action>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const target = action === "monthly" || action === "plus" ? action : free ? "plus" : plan;
  const charge = offerFor(target);
  const end = pass && state.date ? date(Date.parse(state.date + "T12:00:00")) : date(until);
  function save(value: Sample | null) {
    if (!saveSample(value)) {
      setError("Allow browser storage to save your preview.");
      return false;
    }
    setError("");
    return true;
  }
  useEffect(() => {
    const el = dialog.current!;
    if (action || message) el.showModal();
    else el.close();
  }, [action, message]);

  function switchTo(tier: Tier, offer = offerFor(tier)) {
    if (tier !== "free" && !offer) return;
    save({ ...change(state, offer, now), history: state.history });
  }
  function close() {
    setAction(undefined);
    setMessage("");
  }
  const ending = next === "free";
  function confirm() {
    const at = now;
    let result: Sample | null;
    let done = "";
    if (action === "clear") {
      result = null;
      setSelected(undefined);
    } else if (action === "stop" || action === "resume" || (action === "plus" && plan === "monthly")) {
      result = { ...state, next: action === "stop" ? "free" : action === "plus" ? "plus" : undefined };
    } else if (action === "cycle") {
      result = advance(state, offers, at);
      done = result.plan === "free" ? "You’re back on Free" : names[result.plan] + " renewed";
    } else {
      result = change(state, charge, at, action === "parent", "Payment confirmed");
      done = action === "parent" ? "Your parent paid for " + names[target] : "Welcome to " + names[target];
    }
    if (save(result)) setMessage(done);
    setAction(undefined);
  }
  const explain =
    action === "clear"
      ? "Clear simulated usage and billing history on this browser. Your Stripe sandbox is unchanged."
      : action === "stop"
        ? "Keep " + names[plan] + " through " + end + ", then return to Free."
        : action === "resume"
          ? "Your current subscription will renew on " + end + "."
          : action === "cycle"
            ? pass || ending
              ? "End access and return to Free now."
              : "Simulate the next renewal on " + end + " at the " + names[next ?? plan] + " price."
            : action === "plus" && plan === "monthly"
              ? "Keep Pro through " + end + ", then renew at $1.99 a month."
              : "Preview " +
                names[target] +
                " for " +
                money(charge?.cents ?? 0) +
                (target === "sat" ? " once." : " a month.") +
                " This starts a new sample period.";
  const time = state.usage.find((e) => e.at + 86400000 > now);
  const countdown =
    time && now ? new Date(Math.max(0, time.at + 86400000 - now)).toISOString().slice(11, 19) : "";
  return (
    <div className={s.wrap} data-tier={plan}>
      <header>
        <div>
          <Link prefetch={false} href="/settings">Settings</Link> <ChevronRight size={14} /> Subscription
        </div>
        <Link prefetch={false} href="/plans">
          Stripe sandbox <ArrowUpRight size={16} />
        </Link>
      </header>
      <section className={s.hero}>
        <div>
          <strong>
            <FlaskConical size={16} /> Developer preview
          </strong>
          <h1>Plan & usage</h1>
          <p>
            Choose a plan to test its locks and limits on this browser. Reset preview to unlock everything. No
            charges.
          </p>
        </div>
        <StudyBuddy pose="flight" className={s.buddy} />
      </section>
      {verified !== undefined && (
        <section className={s.history}>
          <h2>
            <ReceiptText /> Stripe sandbox account
          </h2>
          {verified ? (
            <>
              <p>
                <strong>{names[verified.plan]}</strong> ·{" "}
                {verified.state === "ending"
                  ? "Renewal stopped"
                  : verified.state === "attention"
                    ? "Payment needs attention"
                    : verified.state === "free"
                      ? "No subscription or pass"
                      : verified.state === "paid"
                        ? "Payment verified"
                        : "Checkout " + verified.state}
                {verified.through &&
                  " · " +
                    (verified.plan === "sat" || verified.state === "ending" ? "Ends " : "Renews ") +
                    date(verified.through * 1000)}
              </p>
              <p>
                {verified.limits.solves} daily {verified.limits.solves === 1 ? "solve" : "solves"} ·{" "}
                {verified.limits.replies ?? "Unlimited"} Tutor messages · {verified.limits.advanced} advanced
                replies
              </p>
              <small>Verified separately from the switcher. Test purchases don’t restrict access.</small>
              <div className={s.row}>
                <button
                  disabled={!now}
                  onClick={() => {
                    const snapshot = verified.plan;
                    setSelected(verified.date);
                    save({
                      ...state,
                      plan: snapshot,
                      parent: verified.parent,
                      until: (verified.through ?? 0) * 1000,
                      next: verified.state === "ending" ? "free" : undefined,
                      date: verified.date,
                    });
                  }}
                >
                  Preview {names[verified.plan]} access
                </button>
              </div>
            </>
          ) : (
            <p>Couldn’t verify the account plan. Refresh to try again.</p>
          )}
          <Link prefetch={false} href="/plans">
            Review billing <ArrowUpRight size={16} />
          </Link>
        </section>
      )}
      <div className={s.top}>
        <h2>Plan switcher</h2>
        <button disabled={!enabled} onClick={() => setAction("clear")}>
          <RotateCcw /> Reset preview
        </button>
      </div>
      <div className={s.tiers}>
        {tiers.map((t) => (
          <button
            key={t}
            data-tier={t}
            disabled={!now || (t === "sat" && !test)}
            aria-pressed={enabled && plan === t}
            onClick={() => {
              if (!enabled || t !== plan) switchTo(t);
            }}
          >
            {t === "free" ? <GraduationCap size={34} /> : <Art kind={t} />}
            <span>
              <b>{names[t]}</b>
              <small>
                {t === "free"
                  ? "No charge"
                  : !offerFor(t)
                    ? "No dates"
                    : money(offerFor(t)!.cents) + (t === "sat" ? " once" : " / month")}
              </small>
            </span>
            {enabled && plan === t && <Check />}
          </button>
        ))}
      </div>
      {pass && (
        <label className={s.date}>
          <CalendarDays />
          Test date
          <select
            value={test?.date}
            onChange={(e) => {
              const chosen = passes.find((o) => o.date === e.target.value);
              setSelected(chosen?.date);
              switchTo("sat", chosen);
            }}
          >
            {passes.map((o) => (
              <option key={o.date} value={o.date}>
                {date(Date.parse(o.date + "T12:00:00"))} · {money(o.cents)}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className={s.columns}>
        <section>
          <h2>Daily usage</h2>
          <p>
            {enabled
              ? "Local activity and simulated requests. Advanced replies count toward Tutor usage."
              : "Choose a plan to start counting usage on this browser."}
          </p>
          {metrics.map(([id, title, Icon]) => (
            <div key={id} className={s.metric}>
              <div>
                <Icon />
                {title}
                <b>{cap[id] === 0 ? "Plus & Pro" : used[id] + " / " + (cap[id] ?? "Unlimited")}</b>
                <button
                  aria-label={"Add " + title + " use"}
                  disabled={
                    !enabled ||
                    used[id] >= (cap[id] ?? Infinity) ||
                    (id === "advanced" && used.replies >= (cap.replies ?? Infinity))
                  }
                  onClick={() => save(record(state, id, Date.now()))}
                >
                  <Plus />
                </button>
              </div>
              {cap[id] !== null && <progress aria-label={title} max={cap[id] || 1} value={used[id]} />}
            </div>
          ))}
          <p>
            <Clock3 />
            {countdown ? "Next slot in " + countdown : "Rolling 24 hours"}
          </p>
          <div className={s.row}>
            <button
              disabled={!enabled}
              onClick={() => {
                let x = { ...state, usage: [] } as Sample;
                for (const k of ["advanced", "replies", "solves"] as const)
                  for (let i = 0; i < (cap[k] ?? 0); i++) x = record(x, k, Date.now());
                save(x);
              }}
            >
              Fill daily limits
            </button>
            <button disabled={!state.usage.length} onClick={() => save({ ...state, usage: [] })}>
              Clear usage
            </button>
          </div>
          <LimitPreview
            key={plan}
            tier={pro ? "monthly" : plan === "plus" ? "plus" : "free"}
            onUpgrade={setAction}
          />
        </section>
        <section>
          <h2>
            {names[plan]} {enabled ? "· Preview" : "· Default"}
          </h2>
          <p>
            {free
              ? "No recurring payment"
              : pass
                ? "Through " + end + " · No renewal"
                : (ending ? "Returns to Free on " : next ? "Switches to Plus on " : "Renews on ") + end}
            {state.parent ? " · Parent paid" : ""}
          </p>
          <ul>
            {(free
              ? [
                  "First lesson in each section",
                  "Question bank and vocabulary",
                  "First Math practice test",
                  "First cheat sheet",
                ]
              : [...benefits.plus, ...(pro ? extraTools : ["First cheat sheet"])]
            ).map((item) => (
              <li key={item}>
                <Check />
                {item}
              </li>
            ))}
          </ul>
          <div className={s.row}>
            {free && <button onClick={() => setAction("plus")}>Try Plus</button>}
            {!pro && (
              <button className={s.primary} onClick={() => setAction("monthly")}>
                Upgrade to Pro
              </button>
            )}
            {plan === "monthly" && !next && (
              <button onClick={() => setAction("plus")}>Downgrade to Plus</button>
            )}
            {!free && !pass && (
              <button onClick={() => setAction(next ? "resume" : "stop")}>
                {next ? "Keep " + names[plan] : "Cancel subscription"}
              </button>
            )}
            {!free && (
              <button onClick={() => setAction("cycle")}>
                {pass || ending ? "Simulate expiry" : "Simulate renewal"}
              </button>
            )}
          </div>
        </section>
      </div>
      <section className={s.history}>
        <h2>
          <ReceiptText /> Billing history
        </h2>
        <p>
          Simulated events only. For Stripe test purchases, open <Link prefetch={false} href="/plans">Plans</Link>.
        </p>
        <div className={s.row}>
          <button onClick={() => setAction("paid")}>Simulate {free ? "Plus" : names[plan]} payment</button>
          <button onClick={() => setAction("parent")}>
            <Users /> Simulate parent payment
          </button>
        </div>
        {state.history.length ? (
          state.history.map((r, i) => (
            <div className={s.entry} key={i}>
              <span>
                {r.label}
                <small>{date(r.at)}</small>
              </span>
              <b>{money(r.cents)}</b>
            </div>
          ))
        ) : (
          <p>No simulated payments yet.</p>
        )}
      </section>
      {invoices !== undefined && (
        <section className={s.history}>
          <h2>
            <ReceiptText /> Stripe sandbox invoices
          </h2>
          <p>
            Recent paid test invoices for this account. <Link prefetch={false} href="/plans">Manage billing</Link>
          </p>
          {invoices === null ? (
            <p>Couldn’t load test invoices. Refresh to try again.</p>
          ) : invoices.length ? (
            invoices.map((invoice, index) => (
              <div key={index} className={s.entry}>
                <span>
                  {invoice.parent ? "Parent payment" : "Payment"} · Paid<small>{date(invoice.at)}</small>
                </span>
                <b>{money(invoice.cents)}</b>
              </div>
            ))
          ) : (
            <p>No paid test invoices yet.</p>
          )}
        </section>
      )}
      <dialog ref={dialog} className={s.modal} onCancel={close} aria-labelledby="dialog-heading">
        {message && <StudyBuddy pose="celebrate" className={s.success} />}
        <strong>Developer preview</strong>
        <h2 id="dialog-heading">{message || (action && actions[action])}</h2>
        <p>{message ? "Your preview has been updated. No money changed hands." : explain}</p>
        <div className={s.row}>
          {!message && <button onClick={close}>Go back</button>}
          <button className={s.primary} onClick={message ? close : confirm}>
            {message ? "Done" : "Confirm preview"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
