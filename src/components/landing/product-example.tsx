"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import MathExpression from "@/components/math-expression";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import { INTERSECTION_EXAMPLE } from "@/lib/product-example";
const Calculator = dynamic(() => import("@/components/desmos-calculator"), { ssr: false, loading: () => <p>Opening the calculator…</p> });

/** Public, deterministic example. Uses the real calculator only on request. */
export function ProductExample() {
  const [method, setMethod] = useState<"graph" | "algebra">("graph");
  const [open, setOpen] = useState(false);
  return <div className="worked-example">
    <div className="example-question"><span>Sample question</span><div><MathExpression latex="y=x^2-4x+1" /><MathExpression latex="y=2x+8" /></div><p>What is the positive x-coordinate where the graphs intersect?</p></div>
    <div className="example-method">
      <div className="example-tabs" role="group" aria-label="Example method"><button aria-pressed={method === "graph"} onClick={() => setMethod("graph")}>Graph the equations</button><button aria-pressed={method === "algebra"} onClick={() => setMethod("algebra")}>Use algebra</button></div>
      {method === "graph" ? <><h3>Use the equations as they are</h3><ol><li>Enter both equations in Desmos</li><li>Click the intersection to the right of the y-axis</li><li>Read its x-coordinate: <strong>7</strong></li></ol><p>No rearranging is needed. The point (7, 22) is on both graphs.</p><button className="example-open" onClick={() => setOpen(value => !value)}>{open ? "Close the calculator" : "Try it in the calculator"} <span aria-hidden="true">↗</span></button></> : <><h3>Set the two expressions equal</h3><ol><li><MathExpression latex="x^2-4x+1=2x+8" /></li><li><MathExpression latex="x^2-6x-7=(x-7)(x+1)=0" /></li><li>The roots are −1 and 7. The positive one is <strong>7</strong>.</li></ol><p>This is a useful alternative if you are comfortable factoring. The graph avoids those transformations.</p></>}
    </div>
    {open && <div className="example-calculator" hidden={method !== "graph"}><CalculatorVerificationProvider><Calculator expressions={INTERSECTION_EXAMPLE.expressions} bounds={INTERSECTION_EXAMPLE.graphBounds} revision={0} /></CalculatorVerificationProvider></div>}
  </div>;
}
