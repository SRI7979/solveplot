"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import MathText from "@/components/math-text";
import { bankPromptSegments, mergeBankHighlightRects, type BankHighlightRect } from "@/lib/question-bank-highlights";
import styles from "./bank-prompt.module.css";

export default function BankPrompt({ prompt, marks }: { prompt: string; marks: string[] }) {
  const root = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const parts = useMemo(() => bankPromptSegments(prompt, marks), [prompt, marks]);
  useLayoutEffect(() => {
    const element = root.current;
    const background = layer.current;
    if (!element || !background) return;
    let disposed = false;
    const paint = () => {
      if (disposed) return;
      const origin = element.getBoundingClientRect();
      const rects: BankHighlightRect[] = [];
      for (const mark of element.querySelectorAll<HTMLElement>("[data-bank-mark]")) {
        const range = document.createRange();
        range.selectNodeContents(mark);
        const fragments = mark.dataset.bankMath !== undefined ? [mark.getBoundingClientRect()] : Array.from(range.getClientRects());
        for (const rect of fragments) rects.push({ left: rect.left - origin.left, right: rect.right - origin.left, top: rect.top - origin.top, bottom: rect.bottom - origin.top });
      }
      background.replaceChildren(...mergeBankHighlightRects(rects).map(rect => {
        const swash = document.createElement("span");
        swash.className = styles.swash;
        Object.assign(swash.style, { left: `${rect.left - 2}px`, top: `${rect.top - 2}px`, width: `${rect.right - rect.left + 4}px`, height: `${rect.bottom - rect.top + 4}px` });
        return swash;
      }));
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(element);
    void document.fonts.ready.then(paint);
    window.addEventListener("resize", paint);
    return () => { disposed = true; observer.disconnect(); window.removeEventListener("resize", paint); };
  }, [parts]);
  return <span ref={root} className={styles.prompt}>
    <span ref={layer} className={styles.layer} aria-hidden="true" />
    <span className={styles.content}>{parts.map(part => {
      const math = part.type === "math";
      const highlighted = part.type === "highlight" || part.highlighted;
      const attributes = { "data-bank-start": part.start, "data-bank-end": part.end, ...(math ? { "data-bank-math": "" } : {}), ...(highlighted ? { "data-bank-mark": "" } : {}) };
      const content = math ? <MathText>{`$${part.value}$`}</MathText> : part.value;
      return highlighted ? <mark key={part.start} {...attributes} className={styles.mark}>{content}</mark>
        : <span key={part.start} {...attributes}>{content}</span>;
    })}</span>
  </span>;
}
