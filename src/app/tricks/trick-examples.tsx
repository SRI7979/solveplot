import { ChevronDown } from "lucide-react";
import styles from "./saved-tricks.module.css";

const examples = [
  {
    title: "Find the minimum of a quadratic",
    topic: "Quadratic functions",
    graph: <><path d="M6 6Q19 60 32 6" /><circle cx="19" cy="33" r="3" /></>,
    steps: <>Enter <i>y = (x − 3)² + 2</i> in Desmos and select the curve. Click its lowest point to see <i>(3, 2)</i>. The minimum is the y coordinate, <b>2</b></>,
  },
  {
    title: "Solve two equations by graphing",
    topic: "Systems of equations",
    graph: <><path d="M4 29L34 9M6 6L32 32" /><circle cx="19" cy="19" r="3" /></>,
    steps: <>Graph <i>y = 2x + 1</i> and <i>y = 7 − x</i> on separate lines. Select either line and click the intersection. The coordinates tell you <b>x = 2</b> and <b>y = 5</b></>,
  },
  {
    title: "Evaluate a function at a given input",
    topic: "Function notation",
    graph: <><path d="M5 33V4M4 32H34M6 28Q25 28 32 5" /><path d="M25 32V18H5" strokeDasharray="2 4" /><circle cx="25" cy="18" r="3" /></>,
    steps: <>Enter <i>f(x) = x² + 1</i> on the first line. Type <i>f(4)</i> on the next line. Desmos substitutes 4 for x and shows <b>17</b></>,
  },
];

export default function TrickExamples() {
  return (
    <section className={styles.examples} aria-label="Example tricks">
      <h2>Example tricks</h2>
      <div className={styles.exampleGrid}>
      {examples.map(({ title, topic, steps, graph }) => (
        <details key={title} className={styles.card}>
          <summary>
            <span className={styles.preview}>
              <svg width="36" height="36" viewBox="0 0 38 38" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" aria-hidden>
                {graph}
              </svg>
            </span>
            <span className={styles.exampleTitle}><small>{topic}</small>{title}</span>
            <span className={styles.exampleAction}>Review trick <ChevronDown size={16} aria-hidden /></span>
          </summary>
          <p>{steps}</p>
        </details>
      ))}
      </div>
    </section>
  );
}
