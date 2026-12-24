"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Gift, BadgeCheck } from "lucide-react";
import { StudyBuddy } from "@/components/study/study-buddy";
import { LogoBurst } from "./plan-reveal";
import s from "./plan-reveal.module.css";

const seen = new Set<string>();
const rewards = {
  plus: ["Plus", "#82dcff", "Explore every lesson, try Question Rush and review your mistakes."],
  monthly: ["Pro", "#ffda79", "Try the Challenge Bank, build custom practice sets and download cheat sheets."],
  sat: ["SAT Pass", "#64f6c6", "Your pass includes every Pro tool, from custom practice to the Challenge Bank."],
};

export default function GrantUnlock({ id, plan, gifted, note, date, until }: { date?: string; until: number; note?: string; gifted: boolean; id: string; plan: keyof typeof rewards }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, accent, copy] = rewards[plan];
  const expires = date
    ? new Date(date).toLocaleDateString("en-US", {dateStyle:"long", timeZone:"UTC"})
    : until > 0 ? new Date(until-1).toLocaleDateString("en-US",{dateStyle:"long",timeZone:"America/New_York"}) : null;
  useEffect(() => {
    const dialog = ref.current!;
    const key = "solveplot:unlocked:" + id;
    function show() {
      if (document.hidden || seen.has(id)) return;
      try {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");
      } catch { /* Fall back to once per document. */ }
      seen.add(id);
      dialog.showModal();
    }
    const frame = requestAnimationFrame(show);
    document.addEventListener("visibilitychange", show);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", show);
      dialog.close();
    };
  }, [id]);

  return (
    <dialog ref={ref} className={s.overlay} onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close();
    }} aria-labelledby="unlock-title" style={{ "--accent": accent } as CSSProperties}>
      <div className={s.unlock}>
      <div className={s.stage} aria-hidden="true">
        <LogoBurst plan={plan} />
        <StudyBuddy pose="flight" className={s.friend} />
        {Array.from({ length: 28 }, (_, i) => (
          <b key={i} style={{ "--angle": i * 360 / 28 + "deg", animationDelay: 1000 + i % 5 * 65 + "ms" } as CSSProperties} />
        ))}
      </div>
      <div className={s.message}>
        <div className={s.source}>{gifted ? <><Gift size={17}/>Gifted to you</> : <><BadgeCheck size={17}/>Purchase confirmed</>}</div>
        <h2 id="unlock-title">{name} unlocked!</h2>
        {plan === "sat" && <div className={s.expiry}>{expires ? "Valid through " + expires + " (ET)" : "No expiration date"}</div>}
        {gifted && note ? <blockquote className={s.note}>{note}</blockquote> : <p>{copy}</p>}
        <button onClick={() => ref.current?.close()}>Let’s go</button>
      </div>
      </div>
    </dialog>
  );
}
