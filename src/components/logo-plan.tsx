"use client";

import { Art } from "@/app/plans/art";
import { names } from "@/lib/billing/simulation";
import { usePreview } from "./plan-simulation";
import styles from "./solveplot-logo.module.css";

export function LogoPlan() {
  const plan = usePreview()?.plan;
  if (!plan || plan === "free") return null;
  return (
    <span className={styles.insignia} title={names[plan]}>
      <Art kind={plan === "plus" ? "plus" : "monthly"} emerald={plan === "sat"} />
    </span>
  );
}
