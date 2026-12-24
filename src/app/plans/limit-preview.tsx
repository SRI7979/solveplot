"use client";
import { useEffect, useRef, useState } from "react";
import { Calculator, MessagesSquare, Clock3, ArrowRight, X, Timer, Sparkles } from "lucide-react";
import { StudyBuddy } from "@/components/study/study-buddy";
import { daily, tutorCooldown } from "@/lib/billing/preview";
import s from "./limits.module.css";

const modes = ["solver", "tutor", "advanced"] as const;
type Mode = (typeof modes)[number];
type Tier = keyof typeof daily;
export default function LimitPreview({
  tier = "plus",
  initial,
  onUpgrade,
}: {
  tier?: Tier;
  initial?: string;
  onUpgrade: (plan: "plus" | "monthly") => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>(modes.find((m) => m === initial) ?? "solver");
  const [plan, setPlan] = useState<Tier>(tier);
  const [remaining, setRemaining] = useState(8512);
  const [opened, setOpened] = useState(modes.some((m) => m === initial));
  const pro = plan === "monthly";
  const burst = pro && mode === "tutor";
  const cap = daily[plan];
  const n =
    mode === "solver"
      ? cap.solves
      : mode === "advanced"
        ? cap.advanced
        : (cap.replies ?? daily.monthly.perMinute);
  const next = plan === "free" ? "plus" : "monthly";
  function show(m: Mode) {
    setMode(m);

    setOpened(true);
  }

  useEffect(() => {
    if (!opened) return;
    const el = dialog.current!;
    el.showModal();
    const now = Date.now();
    const messages = Array.from({ length: daily.monthly.perMinute }, (_, i) => now - i * 2000);
    const end = now + (burst ? tutorCooldown(messages, now) : 8512000);
    function update() {
      setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    }
    update();
    const timer = setInterval(update, 1000);
    return () => {
      clearInterval(timer);
      el.close();
    };
  }, [opened, burst]);
  const unavailable = plan === "free" && mode === "advanced";
  const title = unavailable
    ? "Advanced Tutor"
    : burst
      ? "Give Tutor a moment"
      : mode === "solver"
        ? "You’ve used today’s solves"
        : mode === "advanced"
          ? "Advanced replies used up"
          : "Daily Tutor limit reached";
  const note = unavailable
    ? `Plus includes ${daily.plus.advanced} advanced replies a day. Pro and SAT pass include ${daily.monthly.advanced}.`
    : burst
      ? "Your plan has no daily message cap. You can send another message in a few seconds."
      : mode === "solver"
        ? "You can still review your solutions in History or practice in the question bank."
        : mode === "advanced"
          ? "Switch to standard Tutor to keep going if you have messages left."
          : "Your Solver allowance is separate. You can still review this chat and practice questions.";
  const unit = burst
    ? "messages this minute"
    : mode === "solver"
      ? "daily solves"
      : mode === "advanced"
        ? "advanced replies"
        : "daily messages";
  const time = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
    .slice(burst ? 1 : 0)
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
  const dismiss = () => {
    setOpened(false);
    if (initial) window.history.replaceState(null, "", "/plans#benefits");
  };
  return (
    <div className={s.demo}>
      <strong>Preview limits</strong>
      {modes.map((m, i) => (
        <button key={m} onClick={() => show(m)}>
          {i === 0 ? <Calculator /> : i === 1 ? <MessagesSquare /> : <Sparkles />}
          {["Solver", "Tutor", "Advanced"][i]}
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-labelledby="limit-title"
        className={s.dialog}
        data-mode={mode}
        onCancel={dismiss}
      >
        <div className={s.sky}>
          <button className={s.close} aria-label="Close preview" onClick={dismiss}>
            <X />
          </button>
          <StudyBuddy className={s.buddy} pose={mode === "solver" ? "solve" : "tip"} />
        </div>
        <div className={s.body}>
          <strong className={s.label}>
            {plan === "free" ? "Free" : pro ? "Pro · SAT pass" : "Plus"} ·{" "}
            {mode === "solver" ? "Solver" : "Tutor"}
          </strong>
          <h2 id="limit-title">{title}</h2>
          <p>{note}</p>
          {!unavailable && (
            <div className={s.meter}>
              <div>
                <b>
                  {n} of {n}
                </b>{" "}
                {unit}
              </div>
              <div className={s.track} />
              <div>
                {burst ? <Timer /> : <Clock3 />}
                {remaining
                  ? burst
                    ? "Try again in"
                    : "Next " + (mode === "solver" ? "solve" : "reply") + " in"
                  : "Available again"}{" "}
                {remaining > 0 && <b>{time}</b>}
              </div>
            </div>
          )}
          {!pro && (
            <button
              className={s.primary}
              onClick={() => {
                dismiss();
                onUpgrade(next);
              }}
            >
              {plan === "free"
                ? "Explore Plus"
                : mode === "solver"
                  ? "Get 100 daily solves with Pro"
                  : mode === "advanced"
                    ? "Get 100 advanced replies with Pro"
                    : "Get unlimited Tutor with Pro"}
              <ArrowRight />
            </button>
          )}
          {pro && !burst && (
            <a className={s.primary} href={mode === "solver" ? "/question-bank" : "/tutor"}>
              {mode === "solver" ? "Practice in the question bank" : "Open Tutor"}
              <ArrowRight />
            </a>
          )}
          <button className={s.dismiss} onClick={dismiss}>
            {burst ? "Got it" : "Maybe later"}
          </button>
        </div>
        <footer>
          <span>Preview only</span>
          <div>
            {(["free", "plus", "monthly"] as const).map((t) => (
              <button
                key={t}

                onClick={() => setPlan(t)}
                aria-pressed={t === plan}
              >
                {t === "monthly" ? "Pro / SAT" : t === "plus" ? "Plus" : "Free"}
              </button>
            ))}
          </div>
        </footer>
      </dialog>
    </div>
  );
}
