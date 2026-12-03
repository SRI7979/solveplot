import type { BankDifficulty } from "@/lib/question-bank-types";
import styles from "./difficulty-mix.module.css";

const LEVELS = ["Easy", "Medium", "Hard"] as const;

/** How a test splits across difficulty, as a proportional bar with counts. */
export default function DifficultyMix({ mix }: { mix: Record<BankDifficulty, number> }) {
  return <div className={styles.mix} role="img" aria-label={LEVELS.map(level => `${mix[level]} ${level.toLowerCase()}`).join(", ")}>
    <div className={styles.bar} aria-hidden="true">{LEVELS.filter(level => mix[level] > 0).map(level => <span key={level} data-level={level} style={{ flexGrow: mix[level] }} />)}</div>
    <ul className={styles.legend} aria-hidden="true">{LEVELS.map(level => <li key={level} data-level={level}><i />{mix[level]} {level.toLowerCase()}</li>)}</ul>
  </div>;
}
