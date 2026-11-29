"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { Check } from "lucide-react";
import { BANK_DIFFICULTIES, toggleBankDifficulty, type BankFilters } from "@/lib/question-bank-filters";
import styles from "./bank-difficulty-filter.module.css";

const OPTIONS = ["All", ...BANK_DIFFICULTIES] as const;

export default function BankDifficultyFilter({ value, onChange }: {
  value: BankFilters["difficulties"]; onChange: (value: BankFilters["difficulties"]) => void;
}) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "Home" ? 0 : event.key === "End" ? OPTIONS.length - 1
      : event.key === "ArrowRight" || event.key === "ArrowDown" ? (index + 1) % OPTIONS.length
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (index - 1 + OPTIONS.length) % OPTIONS.length : null;
    if (next === null) return;
    event.preventDefault(); buttons.current[next]?.focus();
  }
  return <div className={styles.filter} role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
    <div className={styles.heading}><span id={`${id}-label`}>Difficulty</span><span id={`${id}-hint`}>Choose one or more</span></div>
    <div className={styles.choices}>
      {OPTIONS.map((level, index) => {
        const selected = level === "All" ? !value.length : value.includes(level);
        return <button key={level} ref={node => { buttons.current[index] = node; }} type="button" className={styles.stop} aria-pressed={selected}
          onKeyDown={event => navigate(event, index)} onClick={() => onChange(level === "All" ? [] : toggleBankDifficulty(value, level))}>
          <span className={styles.marker} aria-hidden="true">{selected && <Check size={11} strokeWidth={2.5} />}</span><span>{level}</span>
        </button>;
      })}
    </div>
  </div>;
}
