"use client";
import { useEffect, useId, useRef } from "react";
import { Calculator, ChartNoAxesCombined, ChartScatter, Check, ChevronDown, ListOrdered, SquareFunction } from "lucide-react";
import { methodApproach } from "@/lib/method-scoring";
import type { MethodSummary } from "@/lib/method-summary";
import styles from "./technique-selector.module.css";
function methodIcon(method: MethodSummary) {
  if (methodApproach(method) === "math") return SquareFunction;
  if (method.techniqueId.includes("regression")) return ChartScatter;
  if (/graph|intercept|vertex|intersection|shared-zero/.test(method.techniqueId)) return ChartNoAxesCombined;
  if (/list|frequency/.test(method.techniqueId)) return ListOrdered;
  return Calculator;
}

export default function TechniqueSelector({
  methods,
  selectedId,
  onSelect,
}: {
  methods: MethodSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const headingId = useId();
  const menu = useRef<HTMLDetailsElement>(null);
  const selected =
    methods.find((method) => method.id === selectedId) ?? methods[0];
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node))
        menu.current.open = false;
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  if (!selected) return null;
  const recommended = selected.badges.includes("Recommended");
  return (
    <section
      className={styles.container}
      aria-labelledby={headingId}
      data-testid="technique-selector"
    >
      <div className={styles.heading}>
        <span className={styles.recommendation}>
          {recommended
            ? "Recommended method"
            : methodApproach(selected) === "math"
              ? "Math alternative"
              : "Alternative method"}
        </span>
        {methods.length > 1 && (
          <details
            className={styles.menu}
            ref={menu}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary className="outlinedControl">
              Other methods <ChevronDown size={14} />
            </summary>
            <div className={styles.options}>
              <p>Choose a method</p>
              {methods.map((method) => {
                const Icon = methodIcon(method);
                return <button
                  key={method.id}
                  type="button"
                  className={styles.option}
                  aria-pressed={method.id === selected.id}
                  onClick={() => {
                    onSelect(method.id);
                    if (menu.current) menu.current.open = false;
                  }}
                >
                  <span className={styles.optionIcon}><Icon size={18} aria-hidden="true" /></span>
                  <span className={styles.optionText}>
                    <strong>{method.name}</strong>
                    <small>
                      {method.badges.includes("Recommended")
                        ? "Recommended · "
                        : ""}
                      {methodApproach(method) === "math"
                        ? "Math way"
                        : "Desmos way"}
                    </small>
                  </span>
                  {method.id === selected.id && <Check className={styles.selectedIcon} size={17} aria-hidden="true" />}
                </button>;
              })}
            </div>
          </details>
        )}
      </div>
      <h3 id={headingId}>{selected.name}</h3>
    </section>
  );
}
