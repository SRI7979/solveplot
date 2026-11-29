"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";
import type { LearnPathId } from "@/lib/learn-catalog";
import styles from "./learn-help.module.css";

export default function LearnHelp({ path }: { path: LearnPathId }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const title = path === "sat" ? "SAT math topics" : "Desmos skills";
  const description = path === "sat"
    ? "Practice the math tested on the SAT: algebra, advanced math, data, geometry, and trigonometry. Each lesson pairs worked examples with exercises and uses Desmos when it helps. Choose a topic you need, then take its four-question checkpoint to check your understanding."
    : "Learn what to type in Desmos and how to read its answers. Start with expressions and graphs, then practice tables, sliders, lists, and fitting unknown values with regression. Use the calculator inside each lesson, answer short exercises, and finish each level with a four-question checkpoint.";
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);
  return <div ref={root} className={styles.help}
    onPointerEnter={event => { if (event.pointerType !== "touch") setOpen(true); }}
    onPointerLeave={event => { if (event.pointerType !== "touch" && !root.current?.contains(document.activeElement)) setOpen(false); }}
    onFocus={() => setOpen(true)}
    onBlur={event => {
      // Touching tooltip text can move focus to its focusable tabpanel ancestor.
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget) && !event.relatedTarget.contains(event.currentTarget)) setOpen(false);
    }}
    onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}>
    <button type="button" aria-label={`About ${title}`} aria-describedby={open ? id : undefined} onClick={() => setOpen(true)}><CircleHelp size={19} /></button>
    {open && <div id={id} className={styles.tooltip} role="tooltip"><strong>{title}</strong><p>{description}</p></div>}
  </div>;
}
