"use client";

// Offline recording source only. A cursor performs manual table entry;
// this does not add table automation to the solver.
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { Upload, ArrowRight, Bookmark, Check } from "lucide-react";
import MathExpression from "@/components/math-expression";
import DesmoLogo from "@/components/desmo-logo";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import type { DesmosCalculatorInstance } from "@/lib/desmos-engine";
import { REGRESSION_DEMO as demo, easeDemo } from "@/lib/product-demo";
import uploadStyles from "@/app/solve/page.module.css";
import solutionStyles from "@/components/solution-explanation.module.css";
import "./recording-scene.css";

type DemoCalculator = Omit<DesmosCalculatorInstance, "setExpression"> & {
  setExpression: (row: Record<string, unknown>) => void;
  mathToPixels: (point: { x: number; y: number }) => { x: number; y: number };
  HelperExpression: (row: { latex: string }) => { numericValue: number };
};
type RecordingWindow = Window & {
  seekDesmoDemo?: (seconds: number) => Promise<void>;
  desmoDemoResult?: () => { a: number; b: number; c: number; answer: number; errors: string[] };
};

export function RegressionQuestion() {
  return <div className="regression-question">
    <p>A quadratic function <i>f</i> has the following values</p>
    <table><tbody><tr><th><i>x</i></th>{demo.x.map(x => <td key={x}>{x}</td>)}</tr><tr><th><i>f</i>(<i>x</i>)</th>{demo.y.map(y => <td key={y}>{y}</td>)}</tr></tbody></table>
    <p>What is <i>f</i>(10)?</p>
  </div>;
}

export default function RecordingScene() {
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const graphHost = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const key = process.env.NEXT_PUBLIC_DESMOS_API_KEY?.trim();
  useEffect(() => {
    if (!ready || !window.Desmos || !graphHost.current || !stage.current) return;
    const root = stage.current;
    const mobile = innerWidth <= 700;
    const calculator = window.Desmos.GraphingCalculator(graphHost.current, {
      expressions: !mobile, settingsMenu: false, zoomButtons: false, keypad: false,
      border: false, expressionsTopbar: true, fontSize: mobile ? 20 : 23,
      showGrid: true, pointsOfInterest: true, trace: true,
    }) as DemoCalculator;
    calculator.setMathBounds({ left: -.6, right: 5.5, bottom: -5, top: 56 });
    const helpers = Object.fromEntries(["a", "b", "c", "a(10)^2+b(10)+c"].map(latex => [latex, calculator.HelperExpression({ latex })]));
    let lastCells = -1, fitted = false, evaluated = false;
    const base = mobile ? { y: 192, h: 510 } : { y: 24, h: 602 };
    function target(selector: string, fallback: [number, number]): [number, number] {
      const el = root.querySelector(selector);
      if (!el) return fallback;
      const b = el.getBoundingClientRect();
      return [b.left + b.width * .5, b.top + b.height * .5];
    }
    function draw(seconds: number) {
      const t = Math.max(0, Math.min(demo.duration, seconds));
      const outro = easeDemo((t - 10.8) / 1.2);
      const solved = t >= 3.05 && t < 12;
      const opacity = easeDemo((t - 3.05) / .35) * (1 - outro);
      root.style.setProperty("--solution-opacity", String(opacity));
      root.style.setProperty("--upload-opacity", String(1 - opacity));
      root.dataset.phase = t < 2 ? "drag" : t < 2.55 ? "uploaded" : t < 3.05 ? "processing" : "solution";
      root.dataset.drop = t >= 1.5 && t < 2 ? "active" : "idle";
      root.dataset.answer = t >= 8 && t < 12 ? "visible" : "hidden";
      root.dataset.fit = t >= 5.35 && t < 12 ? "visible" : "hidden";
      root.dataset.pressing = (t > .72 && t < .9) || (t > 2.42 && t < 2.55) || (t > 3.4 && t < 3.55) || (t > 5.18 && t < 5.35) || (t > 7.65 && t < 7.85) ? "true" : "false";
      const expansion = easeDemo((t - 2.8) / .55) * (1 - outro);
      if (frame.current && mobile) {
        frame.current.style.top = `${base.y - expansion * 168}px`;
        frame.current.style.height = `${base.h + expansion * 168}px`;
        calculator.resize();
      } else if (frame.current) {
        frame.current.style.left = `${172 - expansion * 144}px`;
        frame.current.style.width = `${844 + expansion * 144}px`;
        calculator.resize();
      }
      if (!solved && lastCells !== -1) {
        calculator.setBlank(); lastCells = -1; fitted = false; evaluated = false;
      }
      const cells = t < 3.5 || t >= 12 ? -1 : Math.min(6, Math.max(0, Math.floor((t - 3.7) / .23) + 1));
      root.dataset.cells = String(cells);
      root.dataset.table = t >= 3.5 && t < 12 ? "visible" : "hidden";
      root.dataset.evaluation = t >= 7.85 && t < 12 ? "visible" : "hidden";
      if (solved && cells !== lastCells) {
        calculator.setExpression({ id: "sample-table", type: "table", columns: [
          { latex: "x_1", values: demo.x.map((value, i) => cells > i * 2 ? String(value) : "") },
          { latex: "y_1", values: demo.y.map((value, i) => cells > i * 2 + 1 ? String(value) : ""), color: "#216978", pointSize: 11 },
        ] });
        lastCells = cells;
      }
      if (t >= 5.35 && t < 12 && !fitted) {
        calculator.setExpression({ id: "sample-regression", latex: demo.regression, color: "#216978" });
        fitted = true;
      }
      if (t >= 7.85 && t < 12 && !evaluated) {
        calculator.setExpression({ id: "sample-evaluation", latex: demo.evaluation });
        evaluated = true;
      }
      const source: [number, number] = mobile ? [210, 91] : [128, 195];
      const drop: [number, number] = mobile ? [210, 370] : [562, 272];
      const solve = target(".demo-solve", mobile ? [210, 550] : [562, 470]);
      const plus = target(mobile ? ".demo-table-action" : ".dcg-add-expression-btn", mobile ? [60, 380] : [440, 100]);
      function cellPoint(index: number): [number, number] {
        const selector = mobile ? ".demo-mobile-table" : ".dcg-tabledata";
        return target(`${selector} tr:nth-child(${Math.floor(index / 2) + 2}) td:nth-child(${index % 2 + 1})`, mobile ? [110 + index % 2 * 75, 485 + Math.floor(index / 2) * 34] : [570 + index % 2 * 75, 210 + Math.floor(index / 2) * 34]);
      }
      const cellTarget = cellPoint(0);
      const tableBottom = root.querySelector('.dcg-expressiontable')?.getBoundingClientRect().bottom ?? (mobile ? 580 : 280);
      const regression = target(mobile ? '.demo-mobile-regression' : '[expr-id="sample-regression"] .dcg-mq-editable-field', [mobile ? 200 : 620, tableBottom + 40]);
      const regressionBottom = root.querySelector('[expr-id="sample-regression"]')?.getBoundingClientRect().bottom ?? (mobile ? 620 : 430);
      const evaluation = target(mobile ? '.demo-mobile-evaluation' : '[expr-id="sample-evaluation"] .dcg-mq-editable-field', [mobile ? 200 : 620, regressionBottom + 35]);
      const graphBounds = graphHost.current!.getBoundingClientRect();
      const p = calculator.mathToPixels({ x: 4, y: 35 });
      const plotted: [number, number] = [graphBounds.left + p.x, graphBounds.top + p.y];
      const poses: Array<[number, number, number]> = [
        [0, mobile ? 355 : 72, mobile ? 160 : 560], [.72, ...source], [.9, ...source],
        [1.95, ...drop], [2.12, ...drop], [2.42, ...solve], [2.58, ...solve],
        [3.4, ...plus], [3.55, ...plus], [3.7, ...cellTarget], [5, ...cellPoint(5)],
        [5.2, ...regression], [5.75, ...regression], [6.35, ...plotted], [6.9, ...plotted],
        [7.65, ...evaluation], [8.15, ...evaluation], [9.9, mobile ? 335 : 925, mobile ? 622 : 566],
        [10.8, mobile ? 335 : 925, mobile ? 622 : 566], [12, mobile ? 355 : 72, mobile ? 160 : 560],
      ];
      let i = 0;
      while (i < poses.length - 2 && t > poses[i + 1][0]) i++;
      const [ta, xa, ya] = poses[i], [tb, xb, yb] = poses[i + 1];
      const k = easeDemo((t - ta) / (tb - ta));
      let x = xa + (xb - xa) * k, y = ya + (yb - ya) * k;
      if (t >= 3.7 && t < 5) {
        const step = Math.max(0, (t - 3.7) / .23);
        const from = cellPoint(Math.min(5, Math.floor(step))), to = cellPoint(Math.min(5, Math.floor(step) + 1));
        const u = easeDemo(step - Math.floor(step));
        x = from[0] + (to[0] - from[0]) * u;
        y = from[1] + (to[1] - from[1]) * u;
      }
      if (cursor.current) cursor.current.style.transform = `translate(${x}px, ${y}px)`;
      const drag = t > .8 && t < 2.08;
      if (question.current) {
        const centerX = mobile ? 210 : 128, centerY = mobile ? 91 : 195;
        question.current.style.transform = drag ? `translate(${x - centerX}px, ${y - centerY}px) rotate(-2deg) scale(1.025)` : "none";
        question.current.style.opacity = t < 2.08 ? "1" : String(outro);
        question.current.dataset.lifted = String(drag);
      }
    }
    const recording = window as RecordingWindow;
    recording.seekDesmoDemo = async seconds => {
      draw(seconds);
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    };
    recording.desmoDemoResult = () => ({ a: helpers.a.numericValue, b: helpers.b.numericValue, c: helpers.c.numericValue, answer: helpers["a(10)^2+b(10)+c"].numericValue, errors: Object.values(calculator.expressionAnalysis).filter(row => row?.isError).map(row => String(row?.errorMessage)) });
    draw(0);
    root.dataset.ready = "true";
    return () => { calculator.destroy(); delete recording.seekDesmoDemo; delete recording.desmoDemoResult; };
  }, [ready]);

  return <WorkspaceAppearance><div className="regression-recording" ref={stage}>
    <Script src={`https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(key || "")}`} onReady={() => setReady(true)} />
    <div className="demo-problem" ref={question}><span>Practice question</span><RegressionQuestion /></div>
    <div className="demo-app" ref={frame}>
      <header><DesmoLogo /><span>Solver</span></header>
      <div className="demo-upload-view">
        <div className={`${uploadStyles.uploadZone} demo-drop-zone`}><Upload size={30} /><strong>Drop in a problem</strong><span>Drag a screenshot here</span><span className="demo-uploaded"><RegressionQuestion /></span></div>
        <button className={`${uploadStyles.solveButton} demo-solve`}>Solve <ArrowRight size={18} /></button>
        <span className="demo-processing">Solving your question<span className="demo-progress" /></span>
      </div>
      <div className="demo-solution-view">
        <div className="demo-instructions">
          <span className="demo-recommendation">Recommended method</span><h2>Quadratic regression</h2>
          <div className="demo-instruction"><b>1</b><div><h3>Enter the points in a table</h3><span>(1, 8) &nbsp; (2, 15) &nbsp; (4, 35)</span></div></div>
          <div className="demo-instruction"><b>2</b><div><h3>Fit a quadratic</h3><div className={solutionStyles.equation}><MathExpression latex={demo.regression} /></div><span className="demo-coefficients">a = 1 &nbsp; b = 4 &nbsp; c = 3</span><span className="demo-fitted"><MathExpression latex="f(x)=x^2+4x+3" /></span></div></div>
          <div className="demo-instruction"><b>3</b><div><h3>Evaluate at 10</h3><div className={solutionStyles.equation}><MathExpression latex={demo.evaluation} /></div></div></div>
          <div className={`${solutionStyles.answerBox} demo-answer`}><span>f(10)</span><strong>143</strong><Check size={17} /></div>
          <button className="demo-save"><Bookmark size={15} />Save this trick</button>
        </div>
        <div className="demo-workbench">
          <div className="demo-calculator" ref={graphHost} />
          <div className="demo-mobile-entries">
            <button className="demo-table-action">＋ Table</button>
            <table className="demo-mobile-table"><tbody><tr><th><MathExpression latex="x_1" /></th><th><MathExpression latex="y_1" /></th></tr>{demo.x.map((value, index) => <tr key={value}><td><span data-cell={index * 2 + 1}>{value}</span></td><td><span data-cell={index * 2 + 2}>{demo.y[index]}</span></td></tr>)}</tbody></table>
            <div className="demo-mobile-regression"><MathExpression latex={demo.regression} /><small>a = 1 &nbsp; b = 4 &nbsp; c = 3</small><small><MathExpression latex="f(x)=x^2+4x+3" /></small></div>
            <div className="demo-mobile-evaluation"><MathExpression latex={demo.evaluation} /><strong>= 143</strong></div>
          </div>
        </div>
      </div>
    </div>
    <div className="demo-cursor" ref={cursor}><svg width="26" height="32" viewBox="0 0 26 32"><path d="M2 1v24l6-6 5 11 5-2-5-10h9z" fill="#18353d" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg><span /></div>
    <span className="demo-scene-label">A guided example · table entered by the student</span>
  </div></WorkspaceAppearance>;
}
