"use client";

import { useState } from "react";
import Link from "next/link";
import { History, Bookmark } from "lucide-react";
import MathExpression from "@/components/math-expression";
import { REGRESSION_DEMO } from "@/lib/product-demo";

export function ProductMemory() {
  const [view, setView] = useState<"history" | "saved">("history");
  return <div className="memory-example">
    <div role="group" aria-label="Explore saved work" className="memory-tabs">
      <button aria-pressed={view === "history"} onClick={() => setView("history")}><History size={16} />History</button>
      <button aria-pressed={view === "saved"} onClick={() => setView("saved")}><Bookmark size={16} />Saved tricks</button>
    </div>
    <span className="memory-caption">Sample saved work</span>
    {view === "history" ? <><h3>Find f(10) from three points</h3><p>Quadratic regression</p><div className="memory-answer"><span>Answer</span><strong>143</strong></div><p>Reopen the complete question, calculator entries, and explanation</p><Link href="/history">Open your history <span aria-hidden="true">→</span></Link></> : <><h3>Fit a quadratic to a table</h3><p>Use this when a question gives points on a quadratic and asks for another function value</p><ol><li>Enter the x- and y-values in a table</li><li><MathExpression latex={REGRESSION_DEMO.regression} /></li><li>Evaluate the fitted expression at the requested x-value</li></ol><Link href="/tricks">Open your saved tricks <span aria-hidden="true">→</span></Link></>}
  </div>;
}
