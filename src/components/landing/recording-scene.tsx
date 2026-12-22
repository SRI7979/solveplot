"use client";

// Recording source, imported only by the temporary route in record-product-demo.
// Equations use the application's renderer; the graph is the real Desmos API.
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import MathExpression from "@/components/math-expression";
import { INTERSECTION_EXAMPLE } from "@/lib/product-example";
import type { DesmosCalculatorInstance } from "@/lib/desmos-engine";
import "./recording-scene.css";

export default function RecordingScene() {
  const [stage, setStage] = useState(5);
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const graph = useRef<DesmosCalculatorInstance | null>(null);
  const key = process.env.NEXT_PUBLIC_DESMOS_API_KEY?.trim();
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if (/^[0-5]$/.test(event.key)) setStage(Number(event.key)); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    if (!ready || !host.current || !window.Desmos) return;
    const calculator = window.Desmos.GraphingCalculator(host.current, { expressions: false, settingsMenu: false, zoomButtons: false, keypad: false, border: false, fontSize: 24, showResetButtonOnGraphpaper: false });
    calculator.setExpressions(INTERSECTION_EXAMPLE.expressions.map((row, i) => ({ id: "example-" + i, latex: row.latex, color: i ? "#775895" : "#216878" })));
    calculator.setMathBounds(INTERSECTION_EXAMPLE.graphBounds!);
    graph.current = calculator;
    return () => { calculator.destroy(); graph.current = null; };
  }, [ready]);
  useEffect(() => {
    if (!graph.current) return;
    graph.current.setExpressions([{ id: "read-point", latex: stage >= 2 ? "(7,22)" : "", color: "#192e35", showLabel: true, label: "(7, 22)", labelOrientation: "left", pointSize: 12 } as Parameters<DesmosCalculatorInstance["setExpressions"]>[0][number]]);
  }, [stage, ready]);
  return <div className="recording-scene" data-stage={stage} data-ready={ready}>
    <Script src={`https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(key || "")}`} onReady={() => setReady(true)} />
    <div className="recording-caption">{["Start with one SAT-style question", "Copy the original equations", "Click the positive intersection", "Ask about a confusing step", "Get an explanation in context", "Read the answer: x = 7"][stage]}</div>
    <div className="recording-body">
      <div className="recording-steps">
        <div className="recording-question"><span>Question</span><p>What is the positive x-coordinate of an intersection?</p><MathExpression latex="y=x^2-4x+1" /><MathExpression latex="y=2x+8" /></div>
        <div className="recording-method" data-visible={stage > 0}><span>Recommended method</span><h2>Graph both equations</h2>{INTERSECTION_EXAMPLE.expressions.map((row, i) => <div className="recording-row" key={row.latex}><b>{i + 1}</b><MathExpression latex={row.latex} /></div>)}</div>
        <div className="recording-read" data-visible={stage > 1}><p>The point is (7, 22).<br />Read the <mark data-highlight={stage === 3 || stage === 4}>x-coordinate</mark>.</p>{stage === 3 ? <span className="recording-ask">Ask AI Tutor ↗</span> : <strong>Answer <span>7</span></strong>}</div>
      </div>
      <div className="recording-graph" data-visible={stage > 0}><div ref={host} />
        {stage === 0 && <div className="recording-intro">Upload a question.<br />Get a method you can follow.</div>}
        {stage === 4 && <div className="recording-tutor"><span>About “x-coordinate”</span><h2>Why 7, not 22?</h2><p>Coordinates are written (x, y).</p><p>The first number is the horizontal position. The question asks for x, so read <strong>7</strong>.</p><small>Sample explanation</small></div>}
      </div>
    </div>
  </div>;
}
