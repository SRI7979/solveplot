import { BookOpen, Calculator, ChartNoAxesCombined, MousePointer2, NotebookPen, Variable } from "lucide-react";
import { MATH_REQUIREMENT_LABELS, parseMathRequirements } from "@/lib/math-requirements";
import MathText from "./math-text";
import styles from "./math-requirements.module.css";

const icons = { concepts: BookOpen, algebra: Variable, calculations: Calculator, actions: MousePointer2, desmos: ChartNoAxesCombined, notes: NotebookPen };

export default function MathRequirements({ text }: { text: string }) {
  const items = parseMathRequirements(text);
  if (!items.length) return null;
  return (
    <section className={styles.card} aria-label="Math required" data-testid="hand-math">
      <h4 className={styles.heading}>Math required</h4>
      <dl className={styles.items}>
        {items.map(({ kind, text: content }, index) => {
          const Icon = icons[kind];
          const none = /^(?:none|none required)[.!]?$/i.test(content);
          return (
            <div key={`${kind}-${index}`} className={styles.item} data-kind={kind} data-none={none || undefined}>
              <dt className={styles.label}>
                <span className={styles.icon}><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
                {MATH_REQUIREMENT_LABELS[kind]}
              </dt>
              <dd className={styles.detail}>
                {none ? <span className={styles.none}>None</span> : <MathText>{content}</MathText>}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
