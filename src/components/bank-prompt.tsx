"use client";

import { useRef, useState } from "react";
import MathText from "@/components/math-text";
import { bankPromptParts } from "@/lib/question-bank-highlights";
import styles from "./bank-prompt.module.css";

export default function BankPrompt({ prompt, marks, onRemove }: {
  prompt: string; marks: string[]; onRemove: (value: string) => void;
}) {
  const selectingHighlight = useRef(false);
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);
  return <>{bankPromptParts(prompt, marks).map((part, index) => {
    const math = part.type === "math";
    const content = math ? <MathText>{`$${part.value}$`}</MathText> : part.value;
    const selectionData = math ? { "data-bank-selection-math": part.value } : { "data-bank-selection-text": "" };
    if (part.type !== "highlight" && !part.highlighted) return <span key={index} {...selectionData}>{content}</span>;
    const value = math ? `$${part.value}$` : part.value;
    return <span key={`${index}:${value}`} className={styles.highlight} data-active={activeHighlight === value || undefined}>
      <mark {...selectionData} className={styles.mark} role="button" tabIndex={0}
      aria-label={`Highlighted text: ${part.value}. Show remove option`}
      aria-expanded={activeHighlight === value}
      onPointerUp={() => { selectingHighlight.current = window.getSelection()?.isCollapsed === false; }}
      onClick={() => {
        if (!selectingHighlight.current && window.getSelection()?.isCollapsed !== false) setActiveHighlight(value);
        selectingHighlight.current = false;
      }}
      onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveHighlight(value); } }}>
      {content}
      </mark>
      <button type="button" className={styles.remove} aria-label={`Remove highlight: ${part.value}`}
        onPointerDown={event => event.stopPropagation()}
        onClick={() => { window.getSelection()?.removeAllRanges(); onRemove(value); setActiveHighlight(null); }}>Remove</button>
    </span>;
  })}</>;
}
