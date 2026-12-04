"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import MathText from "@/components/math-text";
import { bankPromptSegments, mergeBankHighlightRects, type BankHighlightRect, type BankPromptSegment } from "@/lib/question-bank-highlights";
import styles from "./bank-prompt.module.css";

function renderSegment(part: BankPromptSegment) {
  const math = part.type === "math";
  const highlighted = part.type === "highlight" || part.highlighted;
  const attributes = { "data-bank-start": part.start, "data-bank-end": part.end, ...(math ? { "data-bank-math": "" } : {}), ...(highlighted ? { "data-bank-mark": "" } : {}) };
  const content = math ? <MathText>{`$${part.value}$`}</MathText> : part.value;
  return highlighted ? <mark key={part.start} {...attributes} className={styles.mark}>{content}</mark>
    : <span key={part.start} {...attributes}>{content}</span>;
}

/** Wrap a formula with its punctuation while retaining each selectable source offset. */
function renderParts(parts: BankPromptSegment[]) {
  const result: ReactNode[] = [];
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    const next = parts[index + 1];
    if (part.type !== "math" || !next || next.type === "math" || !/^[,.;:!?]/.test(next.value)) {
      result.push(renderSegment(part));
      continue;
    }
    const group = [renderSegment(part)];
    let remainder: BankPromptSegment | undefined;
    // Punctuation may be split across several marked and unmarked segments.
    while (index + 1 < parts.length) {
      const following = parts[index + 1];
      const punctuation = following.type !== "math" && following.value.match(/^[,.;:!?]+/)?.[0];
      if (!punctuation) break;
      index++;
      const end = following.start + punctuation.length;
      group.push(renderSegment({ ...following, value: punctuation, end }));
      if (end < following.end) {
        remainder = { ...following, value: following.value.slice(punctuation.length), start: end };
        break;
      }
    }
    result.push(<span className={styles.formulaWithPunctuation} key={part.start}>{group}</span>);
    if (remainder) result.push(renderSegment(remainder));
  }
  return result;
}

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
    <span className={styles.content}>{renderParts(parts)}</span>
  </span>;
}
