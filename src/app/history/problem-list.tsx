import Link from "next/link";
import MathText from "@/components/math-text";
import { METHOD_LABELS } from "@/lib/method-labels";
import type { ProblemSummary } from "@/lib/problem-history";
import { problemPreview } from "@/lib/problem-preview";
import styles from "./page.module.css";

export default function ProblemList({ problems }: { problems: ProblemSummary[] }) {
  return <ul className={styles.list}>
    {problems.map(problem => {
      const preview = problemPreview(problem.question || "Upload needs attention");
      return <li key={problem.id}>
        <Link href={`/history/${problem.id}`} className={styles.problem}>
          <div className={styles.problemMeta}>
            <span className={problem.status === "solved" ? styles.badge : styles.attention}>
              {problem.status === "solved" ? problem.trick || METHOD_LABELS[problem.method] : "Needs attention"}
            </span>
            <time dateTime={problem.created_at}>
              {new Date(problem.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
            </time>
          </div>
          <h2><MathText>{preview.title}</MathText></h2>
          {preview.excerpt && <p className={styles.excerpt}><MathText>{preview.excerpt}</MathText></p>}
          <div className={styles.problemFooter}>
            <span><MathText>{problem.status === "solved" ? `Answer: ${problem.answer}` : "Review upload feedback"}</MathText></span>
            <span className={styles.openLabel}>Open <span aria-hidden="true">→</span></span>
          </div>
        </Link>
      </li>;
    })}
  </ul>;
}
