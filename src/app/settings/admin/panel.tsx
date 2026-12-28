"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ShieldCheck, Search, CalendarDays } from "lucide-react";
import { Art } from "../../plans/art";
import { manageAccess } from "./actions";
import type { Grant } from "@/lib/billing/grants";
import s from "./panel.module.css";
const names = { free: "Free", plus: "Plus", monthly: "Pro", sat: "SAT Pass" };
function describe(grant: Grant | null) {
  return grant
    ? names[grant.plan] +
        (grant.date
          ? " through " +
            new Date(grant.date).toLocaleDateString("en-US", {
              dateStyle: "long",
              timeZone: "UTC",
            })
          : " with no expiration")
    : "No complimentary access";
}
export default function GrantPanel({
  email,
  today,
}: {
  email: string;
  today: string;
}) {
  const [query, setQuery] = useState(email);
  const [account, setAccount] = useState<{
    email: string;
    grant: Grant | null;
  }>();
  const [plan, setPlan] = useState<Grant["plan"] | "free">("monthly");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function run(
    action: "lookup" | "remove" | Grant["plan"],
    recipient = query,
  ) {
    if (busy) return;
    if (
      action !== "lookup" &&
      !confirm(
        action === "remove"
          ? "Remove complimentary access for " + recipient + "?"
          : "Give " +
              recipient +
              " " +
              describe({ plan: action, date: date || null }) +
              "?" + (note.trim() ? "\n\n" + note.trim() : ""),
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const result = await manageAccess({
        email: recipient,
        action,
        note: action === "lookup" || action === "remove" ? "" : note.trim(),
        date: action === "lookup" ? "" : date,
      });
      if (result.error !== undefined) {
        setMessage(result.error);
        setAccount(undefined);
        return;
      }
      setAccount(result);
      setQuery(result.email);
      setPlan(result.grant?.plan ?? "free");
      setNote(result.grant?.note ?? "");
      setDate(result.grant?.date ?? "");
      if (action !== "lookup")
        setMessage(
          action === "remove"
            ? "Complimentary access removed."
            : "Access updated. Refresh the app to see the new plan.",
        );
    } catch {
      setMessage("Connection interrupted. Look up the account again.");
      setAccount(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={s.page}>
      <Link prefetch={false} href="/settings">
        <ArrowLeft size={17} /> Settings
      </Link>
      <h1>
        <ShieldCheck /> Admin
      </h1>
      <section>
        <h2>Complimentary access</h2>
        <p>
          Choose an existing, verified account. Grants never charge a card or
          change a Stripe subscription.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run("lookup");
          }}
        >
          <label htmlFor="recipient">Account email</label>
          <div className={s.row}>
            <input
              id="recipient"
              type="email"
              autoComplete="off"
              required
              disabled={busy}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAccount(undefined);
                setMessage("");
              }}
            />
            <button disabled={busy}>
              <Search size={16} /> Find account
            </button>
          </div>
          <button
            type="button"
            className={s.link}
            disabled={busy}
            onClick={() => run("lookup", email)}
          >
            Use my account
          </button>
        </form>
        {account && (
          <form
            className={s.editor}
            onSubmit={(e) => {
              e.preventDefault();
              void run(plan === "free" ? "remove" : plan, account.email);
            }}
          >
            <strong>{account.email}</strong>
            <p>{describe(account.grant)}</p>
            <div className={s.plans}>
              {(["free", "plus", "monthly", "sat"] as const).map((key) => (
                <button
                  key={key}
                  disabled={busy}
                  type="button"
                  aria-pressed={plan === key}
                  onClick={() => {
                    setPlan(key);
                    setMessage("");
                  }}
                >
                  <Art kind={key === "free" ? "lessons" : key} />
                  {names[key]}
                </button>
              ))}
            </div>
            {plan === "free" ? (
              <p>
                {account.grant
                  ? "Selecting Free removes complimentary access."
                  : "There is no complimentary plan to remove."}{" "}
                Any paid subscription or SAT Pass stays active.
              </p>
            ) : (
              <>
                <label htmlFor="gift-note">Gift message (optional)</label>
                <textarea id="gift-note" rows={3} maxLength={160} value={note} disabled={busy}
                  placeholder="You’ve got this! Good luck on test day."
                  onChange={e => { setNote(e.target.value); setMessage(""); }} />
                <p>Shown when the gift opens. {note.length}/160</p>
                <label htmlFor="expiry">
                  <CalendarDays size={17} /> Last day of access (optional)
                </label>
                <input
                  type="date"
                  id="expiry"
                  min={today}
                  max="9998-12-31"
                  value={date}
                  disabled={busy}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setMessage("");
                  }}
                />
                <p>
                  Access lasts through the selected day in Eastern time. Leave
                  blank for no expiration. The stronger plan always applies.
                </p>
              </>
            )}
            <div className={s.row}>
              <button disabled={busy || (plan === "free" && !account.grant)}>
                {plan === "free" ? "Set to Free" : "Grant " + names[plan]}
              </button>
            </div>
          </form>
        )}
        <div role="status">{busy ? "Checking account…" : message}</div>
      </section>
    </main>
  );
}
