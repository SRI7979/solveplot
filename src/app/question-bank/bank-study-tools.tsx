"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import BankPrompt from "@/components/bank-prompt";
import MathExpression from "@/components/math-expression";
import { selectedBankPromptRanges, updateBankHighlights } from "@/lib/question-bank-highlights";
import { HighlightIcon, NotesIcon, ReferenceIcon } from "./bank-icons";
import styles from "./bank-exercise.module.css";

/** The four tools available while solving a math question. */
export function BankStudyToolbar({ calculator, highlightMode, onHighlight, onReference, onNotes }: {
  calculator: ReactNode;
  highlightMode: boolean;
  onHighlight: () => void;
  onReference: () => void;
  onNotes: () => void;
}) {
  return <div className={styles.tools}>
    {calculator}
    <button type="button" className={styles.quietButton} aria-label="SAT Math reference" onClick={onReference}><ReferenceIcon size={17} /><span>Reference</span></button>
    <button type="button" className={styles.quietButton} aria-label="Notes" onClick={onNotes}><NotesIcon size={18} /><span>Notes</span></button>
    <button type="button" className={styles.quietButton} aria-label="Highlight question text" aria-pressed={highlightMode} onClick={onHighlight}><HighlightIcon size={18} /><span>Highlight</span></button>
  </div>;
}

export function MathReference() {
  return <><p>Common formulas provided on the SAT</p><div className={styles.formulas}>{[
      ["Circle", "A=\\pi r^2,\\quad C=2\\pi r"], ["Rectangle", "A=lw"], ["Triangle", "A=\\frac12 bh"], ["Right triangle", "a^2+b^2=c^2"], ["Rectangular prism", "V=lwh"], ["Cylinder", "V=\\pi r^2h"], ["Sphere", "V=\\frac43\\pi r^3"], ["Cone", "V=\\frac13\\pi r^2h"], ["Pyramid", "V=\\frac13 lwh"], ["30°–60°–90° triangle", "x,\\ x\\sqrt3,\\ 2x"], ["45°–45°–90° triangle", "x,\\ x,\\ x\\sqrt2"],
    ].map(([name, formula]) => <div key={name}><strong>{name}</strong><MathExpression latex={formula} /></div>)}</div><p>A circle has 360° or 2π radians. A triangle’s angles add to 180°.</p><a className={styles.quietButton} href="https://satsuite.collegeboard.org/media/pdf/english-sat-test-directions-bb.pdf" target="_blank" rel="noreferrer">Open College Board’s official reference <ExternalLink size={16} /></a><small className={styles.referenceNote}>Formulas are typeset here for convenience. The linked College Board document contains the official reference, including diagrams.</small></>;
}

export function QuestionNotes({ value, onChange, onDone }: { value: string; onChange: (text: string) => void; onDone: () => void }) {
  return <><p className={styles.muted}>Notes for this question</p>
    <textarea data-textbox="multiline" className={styles.notes} aria-label="Notes for this question" maxLength={4000}
      value={value} onChange={event => onChange(event.target.value)} placeholder="Write a reminder, a method to try, or a question…" />
    <button type="button" className={styles.primary} onClick={onDone}>Done</button></>;
}

export function HighlightablePrompt({ prompt, marks, highlighting, onChange, className = styles.prompt }: {
  prompt: string; marks: string[]; highlighting: boolean; onChange: (marks: string[]) => void; className?: string;
}) {
  const promptRef = useRef<HTMLParagraphElement>(null);
  const applyHighlightSelection = useEffectEvent(() => {
    const selection = window.getSelection();
    const selected = promptRef.current ? selectedBankPromptRanges(promptRef.current, selection) : [];
    if (!selected.length) return;
    const next = updateBankHighlights(prompt, marks, selected, highlighting);
    const changed = next.length !== marks.length || next.some((mark, index) => mark !== marks[index]);
    if (changed) onChange(next);
    if (changed || highlighting) selection?.removeAllRanges();
  });
  useEffect(() => {
    let selecting = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const cancelPending = () => { if (pending) clearTimeout(pending); };
    const start = () => { selecting = true; cancelPending(); };
    const finish = () => {
      if (!selecting) return;
      selecting = false;
      cancelPending();
      pending = setTimeout(applyHighlightSelection, 0);
    };
    const changed = () => {
      cancelPending();
      // Touch selection handles and keyboard selection settle after the range
      // changes; mouse selection is committed only after the drag completes.
      if (!selecting) pending = setTimeout(applyHighlightSelection, 600);
    };
    const element = promptRef.current;
    element?.addEventListener("pointerdown", start);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    document.addEventListener("selectionchange", changed);
    return () => {
      cancelPending();
      element?.removeEventListener("pointerdown", start);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      document.removeEventListener("selectionchange", changed);
    };
  }, [prompt]);
  return <p ref={promptRef} className={className} data-highlighting={highlighting}><BankPrompt prompt={prompt} marks={marks} /></p>;
}
