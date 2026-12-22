"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleHelp, Copy, Lightbulb, RotateCcw } from "lucide-react";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import MathText from "@/components/math-text";
import MathExpression from "@/components/math-expression";
import DesmosCalculator from "@learn/components/desmos-calculator";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import { loadDesmos } from "@/lib/desmos-loader";
import { gradeLessonCheck } from "@learn/lib/lesson-check";
import { recordLessonCompletion } from "@learn/lib/learning-progress";
import type { LessonCalculatorSetup, LessonJourney } from "@learn/lib/lesson-journey-types";
import styles from "./intro-lesson.module.css";
import LessonExit from "@learn/components/lesson-exit";

type Attempt = { input: string; tries: number; correct: boolean; submitted: boolean; assisted: boolean; hint: boolean; why: boolean; feedback: string; invalid: boolean };
const EMPTY: Attempt = { input: "", tries: 0, correct: false, submitted: false, assisted: false, hint: false, why: false, feedback: "", invalid: false };
const subscribe = () => () => {};

/** A separate first-lesson design experiment. All state and content stay on port 3001. */
export default function IntroLesson({ journey, progressScope }: { journey: LessonJourney; progressScope: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [step, setStep] = useState(0);
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [revision, setRevision] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const question = useRef<HTMLElement>(null);
  const swipe = useRef<Animation | null>(null);
  const direction = useRef(1);
  const answer = useRef<HTMLInputElement>(null);
  const changed = useRef(false);
  const complete = step === journey.slides.length;
  const slide = journey.slides[Math.min(step, journey.slides.length - 1)];
  const check = complete ? undefined : slide.check;
  const attempt = attempts[slide.id] ?? EMPTY;
  const resolved = attempt.correct || attempt.assisted;
  const showCalculator = !complete && slide.id !== "explore-rule" && slide.id !== "recap";
  const checks = journey.slides.filter((item) => item.check);
  const correctCount = checks.filter((item) => attempts[item.id]?.correct && !attempts[item.id]?.assisted).length;
  const assistedCount = checks.filter((item) => attempts[item.id]?.assisted).length;
  // Preserve edits between teaching screens that share an identical setup.
  const setups = useMemo(() => {
    const seen = new Map<string, LessonCalculatorSetup>();
    return journey.slides.map(({ calculator }) => {
      const key = JSON.stringify([calculator.expressions, calculator.bounds]);
      if (!seen.has(key)) seen.set(key, calculator);
      return seen.get(key)!;
    });
  }, [journey]);
  const setup = setups[Math.min(step, setups.length - 1)];

  useEffect(() => { void loadDesmos().catch(() => {}); }, []);
  useLayoutEffect(() => {
    if (!changed.current || !question.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = question.current.animate([
      { opacity: .45, transform: `translateX(${direction.current * 18}px)` },
      { opacity: 1, transform: "translateX(0)" },
    ], { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)" });
    swipe.current = animation;
    return () => { animation.cancel(); if (swipe.current === animation) swipe.current = null; };
  }, [step]);
  useEffect(() => { if (changed.current) heading.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    if (complete) recordLessonCompletion(progressScope, "introduction-to-desmos", { answered: correctCount, assisted: assistedCount, total: checks.length });
  }, [complete, progressScope, correctCount, assistedCount, checks.length]);

  function update(change: Partial<Attempt>) {
    setAttempts((previous) => ({ ...previous, [slide.id]: { ...(previous[slide.id] ?? EMPTY), ...change } }));
  }
  function choose(input: string) { update({ input, submitted: false, invalid: false, why: false, feedback: "" }); }
  const go = useCallback((next: number) => {
    if (next < 0 || next > journey.slides.length || next === step) return;
    direction.current = next > step ? 1 : -1;
    changed.current = true;
    setStep(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [journey.slides.length, step]);
  function advance() {
    if (!hydrated || complete) return;
    if (check && !resolved) {
      if (attempt.submitted) {
        update({ submitted: false, invalid: false, why: false });
        answer.current?.focus();
        return;
      }
      if (!attempt.input.trim()) return;
      const grade = gradeLessonCheck(check, attempt.input);
      if (!grade) { update({ invalid: true, feedback: check.kind === "number" ? "Enter a number or a fraction, such as 3/2." : "Choose one answer." }); return; }
      update({ ...grade, tries: attempt.tries + 1, submitted: true, invalid: false });
      return;
    }
    go(step + 1);
  }
  function restart() { setAttempts({}); setRevision((value) => value + 1); go(0); }
  const state = complete || (attempt.submitted && attempt.correct) ? "correct" : attempt.submitted || attempt.invalid ? "incorrect" : "idle";
  const primaryLabel = complete ? "Back to lessons" : check && !resolved ? attempt.submitted ? "Try again" : "Check" : "Continue";

  return <WorkspaceAppearance className={styles.shell}>
    <header className={styles.sessionHeader}>
      <LessonExit href="/learn" className={styles.exit} complete={complete} />
      <div className={styles.progressArea}>
        <div className={styles.progress} role="progressbar" aria-label="Introduction to Desmos progress" aria-valuemin={0} aria-valuemax={journey.slides.length} aria-valuenow={step}>
          <span style={{ width: `${step / journey.slides.length * 100}%` }} />
        </div>
        <div className={styles.milestones} aria-hidden="true">{[0, 1, 2].map((index) => <i key={index} data-done={step >= Math.ceil(journey.slides.length * (index + 1) / 3)} />)}</div>
      </div>
      <span className={styles.slideCount}>{complete ? <Check size={18} /> : `${step + 1} / ${journey.slides.length}`}</span>
    </header>

    <main className={styles.exercise} data-state={state}>
      <div className={styles.lessonName}>Introduction to Desmos</div>
      {step > 0 && !complete && <button type="button" className={styles.previous} onClick={() => go(step - 1)} aria-label="Previous slide"><ArrowLeft size={18} /></button>}
      <div className={styles.content} data-calculator={showCalculator}>
        <section ref={question} className={styles.question} aria-label="Lesson exercise" onClickCapture={(event) => {
          // Finish the entrance before a fixed calculator panel opens.
          if (event.target instanceof Element && event.target.closest('button[aria-label="Full screen"]')) swipe.current?.cancel();
        }}>
          <h1 key={step} ref={heading} tabIndex={-1}>{complete ? "You can now evaluate a function in Desmos." : slide.title}</h1>
          {!complete && <div key={`teaching-${step}`} className={styles.teaching}>{slide.body.map((paragraph) => <p key={paragraph}><MathText>{paragraph}</MathText></p>)}</div>}
          {complete ? <div className={styles.completion}>
            <div className={styles.completionSymbol}><Check size={40} strokeWidth={2.5} /></div>
            <p>You completed {checks.length} checks{assistedCount > 0 ? `, including ${assistedCount} with help` : ""}.</p>
            <ol>{journey.summary.map((text) => <li key={text}><Check size={18} />{text}</li>)}</ol>
            <Link href="/learn/graphing-equations" className={styles.nextLesson}><span>Next lesson<strong>Graphing equations</strong></span><ArrowRight size={20} /></Link>
            <button type="button" className={styles.textButton} onClick={restart}><RotateCcw size={15} />Repeat lesson</button>
          </div> : <>
            {slide.id === "explore-rule" && <FunctionExplorer />}
            {slide.id === "recap" && <div className={styles.recap}>
              <div><span>1</span><div><p>Define the function</p><MathExpression latex="f(x)=3x+2" /></div></div>
              <div><span>2</span><div><p>Enter the input in a new row</p><MathExpression latex="f(4)" /></div></div>
              <div><span><Check size={18} /></span><div><p>Read the output</p><MathExpression latex="14" /></div></div>
            </div>}
            {showCalculator && <>
              {slide.entries && <div className={styles.entries}>{slide.entries.map((entry) => <Entry key={entry.latex} {...entry} />)}</div>}
              <div className={styles.calculator}><CalculatorVerificationProvider>
                <DesmosCalculator expressions={setup.expressions} bounds={setup.bounds} revision={revision} initialExpressionsOpen showStepTrace={false} />
              </CalculatorVerificationProvider></div>
              {setup.expressions.length === 0 && <button type="button" className={`${styles.textButton} ${styles.startOver}`} onClick={() => setRevision((value) => value + 1)}><RotateCcw size={14} />Start over</button>}
            </>}
            {check?.kind === "choice" && <fieldset className={styles.answers} disabled={resolved}>
              <legend className={styles.srOnly}>{slide.title}</legend>
              {check.choices.map((choice, index) => <label key={choice.id} data-selected={attempt.input === choice.id} data-correct={attempt.submitted && attempt.correct && attempt.input === choice.id} data-wrong={attempt.submitted && !attempt.correct && attempt.input === choice.id}>
                <input type="radio" name={`intro-${slide.id}`} value={choice.id} checked={attempt.input === choice.id} onChange={() => choose(choice.id)} aria-describedby={attempt.submitted || attempt.invalid ? "intro-feedback" : undefined} />
                <span className={styles.answerKey}>{attempt.submitted && attempt.correct && attempt.input === choice.id ? <Check size={16} /> : index + 1}</span>
                <span><MathText>{choice.text}</MathText></span>
              </label>)}
            </fieldset>}
            {check?.kind === "number" && <form className={styles.numberAnswer} onSubmit={(event) => { event.preventDefault(); if (!attempt.submitted && !resolved) advance(); }}>
              <label htmlFor="intro-answer">Your answer{check.unit ? ` (${check.unit})` : ""}</label>
              <input ref={answer} id="intro-answer" inputMode="text" autoComplete="off" spellCheck={false} maxLength={80} placeholder="Enter a number" value={attempt.input} disabled={resolved} onChange={(event) => choose(event.target.value)} aria-invalid={attempt.invalid || (attempt.submitted && !attempt.correct)} aria-describedby={attempt.submitted || attempt.invalid ? "intro-feedback" : undefined} />
            </form>}
          </>}
        </section>
      </div>

      <footer className={styles.footer}>
        <div className={styles.feedback} id="intro-feedback" role="status" aria-live="polite">
          {!complete && (attempt.submitted || attempt.invalid || attempt.assisted) && <>
            <div className={styles.feedbackHeading}><span>{resolved ? <Check size={18} /> : <Lightbulb size={18} />}</span><strong>{attempt.assisted ? "Let’s work through it." : attempt.correct ? "That’s right!" : attempt.invalid ? "Check the format." : "Give it another try."}</strong></div>
            {(state === "incorrect" || attempt.why || attempt.assisted) && <div className={styles.explanation}>
              <p>{attempt.feedback || check?.explanation || ""}</p>
              {attempt.assisted && check?.kind === "number" && <ol>{check.solution.map((text) => <li key={text}>{text}</li>)}</ol>}
            </div>}
          </>}
          {!complete && check && attempt.hint && !resolved && <p className={styles.hint}><Lightbulb size={16} /><span>{check.hint}</span></p>}
        </div>
        <div className={styles.actions}>
          {check && resolved && !attempt.assisted && <button type="button" className={styles.secondary} aria-expanded={attempt.why} onClick={() => update({ why: !attempt.why })}><span>Why?<ChevronDown size={16} data-open={attempt.why} /></span></button>}
          {check && !resolved && attempt.tries < 2 && <button type="button" className={styles.hintButton} aria-expanded={attempt.hint} onClick={() => update({ hint: !attempt.hint })}><Lightbulb size={17} /><span>{attempt.hint ? "Hide hint" : "Hint"}</span></button>}
          {check && !resolved && attempt.tries >= 2 && <button type="button" className={styles.secondary} onClick={() => update({ assisted: true, submitted: false, invalid: false, feedback: check.explanation, hint: false })}><span>Show me how<CircleHelp size={16} /></span></button>}
          {complete ? <Link href="/learn" className={styles.primary}><span>{primaryLabel}<ArrowRight size={17} /></span></Link> : <button type="button" className={styles.primary} disabled={!hydrated || Boolean(check && !resolved && !attempt.submitted && !attempt.input.trim())} onClick={advance}><span>{primaryLabel}{primaryLabel === "Continue" && <ArrowRight size={17} />}</span></button>}
        </div>
      </footer>
    </main>
  </WorkspaceAppearance>;
}

function Entry({ latex, label }: { latex: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timeout.current) clearTimeout(timeout.current); }, []);
  return <div className={styles.entry}><span>{label}</span><MathExpression latex={latex} /><button type="button" onClick={async () => {
    try { await navigator.clipboard.writeText(latex); setCopied(true); setFailed(false); if (timeout.current) clearTimeout(timeout.current); timeout.current = setTimeout(() => setCopied(false), 1800); }
    catch { setFailed(true); }
  }} aria-label={copied ? "Copied" : `Copy ${label.toLowerCase()}`} title={copied ? "Copied" : "Copy expression"}>{copied ? <Check size={16} /> : <Copy size={16} />}</button>{failed && <small role="status">Select the expression to copy it.</small>}</div>;
}

function FunctionExplorer() {
  const [input, setInput] = useState(4);
  const output = input * 3 + 2;
  const x = 42 + input * 43;
  const y = 235 - output * 10;
  return <div className={styles.explorer}>
    <div className={styles.functionRule}><MathExpression latex="f(x)=3x+2" /></div>
    <div className={styles.explorerVisual}>
      <div className={styles.machine}>
        <div className={styles.inputOutput}><span>Input</span><strong key={`x-${input}`}>{input}</strong></div>
        <ArrowRight size={20} className={styles.machineArrow} />
        <div className={styles.rule}><span>× 3</span><span>+ 2</span></div>
        <ArrowRight size={20} className={styles.machineArrow} />
        <div className={styles.inputOutput} data-output><span>Output</span><strong key={`y-${output}`}>{output}</strong></div>
      </div>
      <svg className={styles.plot} viewBox="0 0 340 270" role="img" aria-label={`The function f of x equals 3x plus 2, with the point (${input}, ${output}) selected.`}>
        <g className={styles.grid}>{[0, 1, 2, 3, 4, 5, 6].map((n) => <line key={`x${n}`} x1={42 + n * 43} x2={42 + n * 43} y1="25" y2="235" />)}{[0, 5, 10, 15, 20].map((n) => <line key={`y${n}`} x1="42" x2="315" y1={235 - n * 10} y2={235 - n * 10} />)}</g>
        <path className={styles.axis} d="M42 18V235H320" />
        <g className={styles.axisLabels}>{[0, 2, 4, 6].map((n) => <text key={n} x={42 + n * 43} y="254" textAnchor="middle">{n}</text>)}{[5, 10, 15, 20].map((n) => <text key={n} x="30" y={240 - n * 10} textAnchor="end">{n}</text>)}<text x="326" y="239">x</text><text x="37" y="12">y</text></g>
        <path className={styles.functionLine} d="M42 215L300 35" />
        <path className={styles.guides} d={`M42 ${y}H${x}V235`} />
        <circle className={styles.pointHalo} cx={x} cy={y} r="13" />
        <circle className={styles.point} cx={x} cy={y} r="6" />
        <g className={styles.pointLabel} style={{ transform: `translate(${Math.min(x + 12, 230)}px, ${Math.max(y - 40, 7)}px)` } as CSSProperties}><rect width="82" height="29" rx="7" /><text x="41" y="19" textAnchor="middle">({input}, {output})</text></g>
      </svg>
    </div>
    <div className={styles.explorerControls}>
      <label htmlFor="function-input">Change the input<span aria-live="polite"><MathExpression latex={`f(${input})=${output}`} /></span></label>
      <div className={styles.range}><span>0</span><input id="function-input" type="range" min="0" max="6" step="1" value={input} onChange={(event) => setInput(Number(event.target.value))} aria-valuetext={`${input}; output ${output}`} style={{ "--range-progress": `${input / 6 * 100}%` } as CSSProperties} /><span>6</span></div>
    </div>
  </div>;
}
