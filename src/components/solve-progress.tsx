import styles from "./solve-progress.module.css";

export type SolvePhase = "discovering" | "checking" | "explaining";
const phases: { id: SolvePhase; label: string; title: string; detail: string }[] = [
  { id: "discovering", label: "Find a method", title: "Finding your Desmos approach", detail: "Reading the question and comparing calculator methods." },
  { id: "checking", label: "Check the steps", title: "Checking the calculator steps", detail: "Testing the entries in Desmos before showing them." },
  { id: "explaining", label: "Explain", title: "Your steps are ready", detail: "Writing the explanation. You can already use the calculator." },
];

/** Event-driven stages only: no timers, invented percentages or timed claims. */
export default function SolveProgress({ phase }: { phase: SolvePhase }) {
  const active = phases.findIndex(item => item.id === phase);
  const current = phases[active];
  return <div className={styles.progress} data-solve-phase={phase}>
    <div className={styles.heading} role="status" aria-live="polite" aria-atomic="true">
      <span className={styles.mark} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M3 17c5 0 4-10 9-10s4 10 9 10M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span>
      <div><strong>{current.title}</strong><p>{current.detail}</p></div>
    </div>
    <ol className={styles.stages} aria-label="Solution progress">
      {phases.map((item, index) => <li key={item.id} data-state={index < active ? "done" : index === active ? "active" : "waiting"} aria-current={index === active ? "step" : undefined}>
        <span className={styles.track} aria-hidden="true" /><span>{item.label}</span>
      </li>)}
    </ol>
  </div>;
}
