import { LogoPlan } from "./logo-plan";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import styles from "./solveplot-logo.module.css";

export function SolvePlotMark() {
  return (
    <svg width="27" height="27" viewBox="0 0 24 24" fill="none" focusable="false">
      <path
        d="M3 17c5 0 4-10 9-10s4 10 9 10M3 12h18"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SolvePlotLogo({ centered = false, variant = "default" }: { centered?: boolean; variant?: "default" | "workspace" }) {
  return (
    <Link prefetch={false}
      href="/?landing=1"
      className={`${styles.logo}${centered ? ` ${styles.centered}` : ""}${variant === "workspace" ? ` ${styles.workspaceLogo}` : ""}`}
      aria-label={`${BRAND.name} home`}
    >
      <span className={styles.mark} aria-hidden="true">
        <SolvePlotMark />
        {!centered && <LogoPlan />}
      </span>
      <span className={styles.wordmark}>{BRAND.name}</span>
    </Link>
  );
}
