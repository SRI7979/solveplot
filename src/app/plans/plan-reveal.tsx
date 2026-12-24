"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { SolvePlotMark } from "@/components/solveplot-logo";
import { Art } from "./art";
import s from "./plan-reveal.module.css";

// The document survives client navigation and is replaced on a browser reload.
export default function PlanReveal() {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const flags = document.documentElement.dataset;
      if (flags.plansSeen) return;
      flags.plansSeen = "true";
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      className={s.reveal}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setPlaying(false);
      }}
    >
      <LogoBurst />
    </div>
  );
}

export function LogoBurst({ plan }: { plan?: "plus" | "monthly" | "sat" }) {
  return (
      <div className={s.burst}>
        <div className={s.logo}>
          <span className={s.left}>
            <SolvePlotMark />
          </span>
          <span className={s.right}>
            <SolvePlotMark />
          </span>
          <svg className={s.crack} viewBox="0 0 100 100">
            <path d="M55 0 40 39 59 51 43 100" stroke="white" strokeWidth="4" fill="none" pathLength="1" />
          </svg>
        </div>
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} style={{ "--angle": i * 22.5 + 8 + "deg" } as CSSProperties} />
        ))}
        {plan ? <span className={s.reward}><Art kind={plan} /></span> : <>
        <span className={s.gem}>
          <Art kind="plus" />
        </span>
        <span className={s.crown}>
          <Art kind="monthly" />
        </span>
        <span className={s.pass}>
          <Art kind="sat" />
        </span></>}
      </div>
  );
}
