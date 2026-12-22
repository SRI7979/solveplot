"use client";

import { useState, type ReactNode } from "react";
import styles from "./solution-methods.module.css";

type Props = {
  heading: ReactNode;
  headerClassName: string;
  calculator: ReactNode;
  answer?: ReactNode;
  mathSolution: string;
  children: ReactNode;
};

export default function SolutionMethods({ heading, headerClassName, calculator, answer, mathSolution, children }: Props) {
  const [method, setMethod] = useState<"Desmos" | "Math">("Desmos");
  return <>
    <div className={headerClassName}>
      <h2>{heading}</h2>
      <div className={styles.actions}>
        <div className={styles.pill} role="group" aria-label="Solution method">
          {(["Desmos", "Math"] as const).map(label =>
            <button key={label} type="button" aria-pressed={method === label} onClick={() => setMethod(label)}>{label}</button>
          )}
        </div>
        {calculator}
      </div>
    </div>
    {answer}
    {method === "Desmos" ? children : <section className={styles.math} aria-label="Math solution">
      <h3>Math solution</h3>
      <p>{mathSolution}</p>
    </section>}
  </>;
}
