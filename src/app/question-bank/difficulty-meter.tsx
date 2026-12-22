import type { BankDifficulty } from "@/lib/question-bank-types";
import styles from "./difficulty-meter.module.css";

const LEVEL: Record<BankDifficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };

/** Three bars filled to the question's level, as in the SAT question bank. */
export default function DifficultyMeter({ difficulty, label = true }: { difficulty: BankDifficulty; label?: boolean }) {
  return <span className={styles.meter} data-level={LEVEL[difficulty]}>
    <span className={styles.bars} aria-hidden="true"><i /><i /><i /></span>
    <span className={label ? undefined : styles.srOnly}>{difficulty}</span>
  </span>;
}
