import { Bookmark } from "lucide-react";
import styles from "./bank-exercise.module.css";

export default function NavigatorLegend({ graded = true, review = true }) {
  return (
    <div className={styles.navLegend}>
      <span><i data-status="current" /> Current</span>
      <span><i data-status="new" /> Unanswered</span>
      <span><i data-status="answered" /> Answered</span>
      {graded && <><span><i data-status="correct" /> Correct</span><span><i data-status="incorrect" /> Incorrect</span></>}
      {review && <span><Bookmark size={13} fill="currentColor" aria-hidden="true" /> For review</span>}
    </div>
  );
}
