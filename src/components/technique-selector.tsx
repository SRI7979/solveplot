"use client";

import { useId } from "react";
import type { MethodSummary } from "@/lib/method-summary";
import styles from "./technique-selector.module.css";

/** Every alternative is reachable without a clipped strip of tabs. */
export default function TechniqueSelector({ methods, selectedId, onSelect }: {
  methods: MethodSummary[]; selectedId: string; onSelect: (id: string) => void;
}) {
  const id = useId();
  const selected = methods.find(method => method.id === selectedId) ?? methods[0];
  if (!selected) return null;
  return <section className={styles.container} data-testid="technique-selector">
    <label htmlFor={id}>Solving method</label>
    <select id={id} value={selected.id} onChange={event => onSelect(event.target.value)}>
      {methods.map(method => <option key={method.id} value={method.id}>{method.name}{method.badges.includes("Recommended") ? " · Recommended" : ""}</option>)}
    </select>
    <details className={styles.details}>
      <summary>About this method{methods.length > 1 ? ` · ${methods.length} available` : ""}</summary>
      <p>{selected.shape}</p>
      <p>Recommendations weigh calculator setup, work by hand, recalled facts, and repeated adjustments. Fewer lines alone do not make a method easier.</p>
    </details>
  </section>;
}
