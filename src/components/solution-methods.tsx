"use client";

import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { splitMathText } from "@/lib/math-text";
import MathExpression from "./math-expression";
import MathText from "./math-text";
import styles from "./solution-methods.module.css";

type Props = {
  heading: ReactNode;
  headerClassName: string;
  calculator: ReactNode;
  answer?: ReactNode;
  mathSolution: string;
  mathAnswer?: string;
  children: ReactNode;
};

export default function SolutionMethods({ heading, headerClassName, calculator, answer, mathSolution, mathAnswer, children }: Props) {
  const [method, setMethod] = useState<"Desmos" | "Math">("Desmos");
  return <>
    <div className={headerClassName}>
      <h2>{heading}</h2>
      <div className={styles.actions}>
        <div className={`${styles.pill} studySwitch`} role="group" aria-label="Solution method">
          {(["Desmos", "Math"] as const).map(label =>
            <button key={label} type="button" aria-pressed={method === label} onClick={() => setMethod(label)}>{label}</button>
          )}
        </div>
        {calculator}
      </div>
    </div>
    {answer}
    {method === "Desmos" ? children : <section className={styles.math} aria-label="Math solution">
      {mathAnswer && <div className={styles.result}><Check size={18} aria-hidden="true" /> Answer <strong><MathText>{mathAnswer}</MathText></strong></div>}
      <h3>Working by hand</h3>
      <ol>
        {mathSolution.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])|\n+/).filter(Boolean).map((step, index) =>
          <li key={index}><span aria-hidden="true">{index + 1}</span><div><MathStep text={step} /></div></li>
        )}
      </ol>
    </section>}
  </>;
}

// Display a concluding equation separately. Keep formulas in context when prose follows.
function MathStep({ text }: { text: string }) {
  const parts = splitMathText(text);
  const lastIndex = parts.length - (parts.at(-1)?.value === "." ? 2 : 1);
  const end = parts[lastIndex];
  if (end?.type !== "math" || !/[=<>]|\\(?:le|ge|approx)\b/.test(end.value)) return <MathText>{text}</MathText>;
  return parts.slice(0, lastIndex + 1).map((part, i) => {
    if (part.type === "text") return part.value;
    const formula = <MathExpression key={i} latex={part.value} />;
    return i === lastIndex
      ? <span className={styles.calculation} key={i}>{formula}</span>
      : formula;
  });
}
