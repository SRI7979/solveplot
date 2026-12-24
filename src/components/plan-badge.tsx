"use client";
import { locked, tools, type Feature } from "@/lib/billing/preview-gates";
import { usePreview } from "./plan-simulation";
import s from "./plan-badge.module.css";

export function PlanBadge({ feature }: { feature?: Feature }) {
  const preview = usePreview();
  if (!feature || !locked(preview, feature)) return null;
  const plus = tools[feature][0] === "plus";
  const label = plus ? "Requires Plus" : "Requires Pro or SAT Pass";
  return (
    <span
      className={s.badge}
      data-plan-mark={plus ? "plus" : "pro"}
      role="img"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        {plus ? (
          <>
            <path d="M6 3h12l5 7-11 12L1 10Z" />
            <path fill="#fff" opacity=".57" d="M6 3h12l-6 7H1Z" />
            <path fill="#fff" opacity=".34" d="m12 22-5-12h10Z" />
            <path fill="#165aa0" opacity=".33" d="M1 10h6l5 12zm16 0h6L12 22Z" />
          </>
        ) : (
          <>
            <path d="M2 6.5 7.5 11 12 3l4.5 8L22 6.5 19.7 17H4.3Z" />
            <rect x="4.6" y="18.4" width="14.8" height="2.7" rx="1.35" />
            <path d="m12 9 2.1 3-2.1 3-2.1-3Z" fill="white" opacity=".86" />
          </>
        )}
      </svg>
    </span>
  );
}
