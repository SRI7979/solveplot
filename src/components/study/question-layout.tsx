"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Bookmark,
  GripVertical,
  Check,
  ChevronDown,
  LockKeyhole,
  MapPin,
  Pause,
  Play,
  X,
} from "lucide-react";
import MathExpression from "@/components/math-expression";
import MathText from "@/components/math-text";
import DifficultyMeter from "@/app/question-bank/difficulty-meter";
import NavigatorLegend from "@/app/question-bank/navigator-legend";
import { parseBankNumber } from "@/lib/question-bank-answer";
import b from "@/app/question-bank/bank-exercise.module.css";
import s from "./question-layout.module.css";

export function PracticeTimer() {
  const [seconds, setSeconds] = useState(0);
  const [paused, pause] = useState(false);
  const [hidden, hide] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <>
      {!hidden && (
        <strong>
          {[Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":")}
        </strong>
      )}
      <div className={b.timerControls}>
        <button
          type="button"
          aria-label={paused ? "Resume timer" : "Pause timer"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>
        <button type="button" onClick={() => hide(!hidden)}>
          {hidden ? "Show timer" : "Hide"}
        </button>
      </div>
    </>
  );
}
export function QuestionToolbar({
  title,
  exit,
  timer,
  tools,
  directions,
  progress,
  inert,
}: {
  title: string;
  exit: ReactNode;
  timer?: ReactNode;
  tools?: ReactNode;
  directions?: () => void;
  progress?: number;
  inert?: boolean;
}) {
  return (
    <header className={b.practiceToolbar + " " + s.toolbar} inert={inert}>
      {progress !== undefined && (
        <div className={b.setProgress} aria-hidden="true">
          <span style={{ width: 100 * progress + "%" }} />
        </div>
      )}
      <div className={b.navigation}>
        {exit}
        <div className={b.setTitle}>
          <strong title={title}>{title}</strong>
          {directions && (
            <button type="button" className={b.directions} onClick={directions}>
              <span>Directions</span>
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </div>
      <div className={b.timer}>{timer}</div>
      {tools}
    </header>
  );
}

export function QuestionCard({
  number,
  skill,
  difficulty,
  review,
  onCrossOut,
  crossOut,
  passage,
  passageTitle = "Reading passage",
  flash,
  answered,
  children,
}: {
  number: number;
  skill?: string;
  difficulty?: string;
  review?: { marked: boolean; toggle: () => void; flag?: boolean };
  onCrossOut?: () => void;
  crossOut?: boolean;
  passage?: ReactNode;
  passageTitle?: string;
  flash?: boolean;
  answered?: boolean;
  children: ReactNode;
}) {
  const [split, setSplit] = useState(50);
  const frame = useRef<HTMLElement>(null);
  const resize = (value: number) => setSplit(Math.min(62, Math.max(38, Math.round(value))));
  const mark = review?.flag ? "Flag" : "Mark";
  const label = review?.marked ? (review.flag ? "Flagged" : "Marked") : mark;
  return (
    <article
      ref={frame}
      className={b.question + " " + s.frame}
      data-passage={!!passage}
      data-flash={flash || undefined}
      data-answered={answered || undefined}
      style={passage ? ({ "--passage-width": split + "%" } as CSSProperties) : undefined}
    >
      {passage && (
        <>
          <section className={s.reading} aria-label={passageTitle}>
            {passage}
          </section>
          <div
            className={s.splitter}
            tabIndex={0}
            role="separator"
            aria-label="Resize reading passage"
            aria-orientation="vertical"
            aria-valuemin={38}
            aria-valuemax={62}
            aria-valuenow={split}
            onDoubleClick={() => resize(50)}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = frame.current!.getBoundingClientRect();
              resize((100 * (e.clientX - box.left)) / box.width);
            }}
            onKeyDown={(e) => {
              const steps: Record<string, number> = {
                ArrowLeft: split - 2,
                ArrowRight: split + 2,
                Home: 38,
                End: 62,
                Enter: 50,
              };
              if (!Object.hasOwn(steps, e.key)) return;
              e.preventDefault();
              e.stopPropagation();
              resize(steps[e.key]);
            }}
          >
            <GripVertical size={16} aria-hidden />
          </div>
        </>
      )}
      <section className={s.panel} aria-label={skill || "Question"}>
        <div className={s.bar}>
          <span className={b.questionNumber + " " + s.number} aria-label={"Question " + number}>
            {number}
          </span>
          {review && (
            <button
              type="button"
              className={b.reviewButton}
              aria-label={label + " for review"}
              title={label + " for review"}
              aria-pressed={review.marked}
              onClick={review.toggle}
            >
              <Bookmark size={16} fill={review.marked ? "currentColor" : "none"} />
              <span>{label} for review</span>
            </button>
          )}
          {skill && (
            <span className={s.skill} title={skill}>
              {skill}
            </span>
          )}
          <div className={s.tools}>
            {(difficulty === "Easy" || difficulty === "Medium" || difficulty === "Hard") && (
              <span className={s.meter} title={difficulty}>
                <DifficultyMeter difficulty={difficulty} />
              </span>
            )}
            {onCrossOut && (
              <button
                type="button"
                className={b.crossOutToggle}
                aria-pressed={crossOut}
                aria-label="Cross out answer choices"
                title="Cross out answer choices"
                onClick={onCrossOut}
              >
                <span>ABC</span>
              </button>
            )}
          </div>
        </div>
        <div className={s.content}>{children}</div>
      </section>
    </article>
  );
}

export function AnswerAction({
  checked,
  disabled,
  showing,
  onCheck,
  onExplain,
}: {
  checked: boolean;
  disabled?: boolean;
  showing: boolean;
  onCheck: () => void;
  onExplain: () => void;
}) {
  return checked ? (
    <button type="button" className={b.explainAnswer} aria-expanded={showing} onClick={onExplain}>
      {showing ? "Hide" : "Explain"}
    </button>
  ) : (
    <button
      type="button"
      className={b.checkAnswer}
      aria-label="Check answer"
      disabled={disabled}
      onClick={onCheck}
    >
      Check
    </button>
  );
}

export type ChoiceState = "correct" | "incorrect" | undefined;
export function QuestionChoices({
  choices,
  selected,
  onPick,
  math,
  disabled,
  name,
  stateOf,
  hidden = [],
  onStrike,
  protectSelection,
  action,
}: {
  choices: readonly string[];
  selected: number;
  onPick: (index: number) => void;
  math?: boolean;
  disabled?: boolean;
  name?: string;
  stateOf?: (choice: string, index: number) => ChoiceState;
  hidden?: number[];
  onStrike?: (index: number) => void;
  protectSelection?: boolean;
  action?: ReactNode;
}) {
  const group = useId();
  return (
    <fieldset className={b.choices} disabled={disabled} data-cross-out={!!onStrike}>
      <legend className={b.srOnly}>Choose an answer</legend>
      {choices.map((choice, i) => {
        const letter = String.fromCharCode(65 + i);
        const state = stateOf?.(choice, i);
        const out = hidden.includes(i),
          checked = !out && selected === i;
        return (
          <div className={b.choiceRow + " " + s.row} key={choice}>
            <div className={b.choiceCard + " " + s.choice} data-state={state}>
              <label className={b.choice} data-selected={checked} data-state={state} data-eliminated={out}>
                <input
                  type="radio"
                  name={name ?? group}
                  value={choice}
                  disabled={out}
                  checked={checked}
                  onChange={() => onPick(i)}
                />
                <span className={b.choiceLetter}>
                  {state ? (
                    <>
                      <span className={b.srOnly}>{letter}</span>
                      {state === "correct" ? (
                        <Check size={18} aria-hidden="true" />
                      ) : (
                        <X size={18} aria-hidden="true" />
                      )}
                    </>
                  ) : (
                    letter
                  )}
                </span>
                <span className={b.choiceText}>{math ? <MathText>{choice}</MathText> : choice}</span>
                {state && (
                  <span className={b.srOnly}>{state === "correct" ? "Correct answer" : "Incorrect"}</span>
                )}
              </label>
              {checked && action}
            </div>
            {onStrike && (
              <button
                type="button"
                className={b.eliminate}
                disabled={protectSelection && checked}
                aria-label={(out ? "Restore" : "Cross out") + " choice " + letter}
                aria-pressed={out}
                onClick={() => onStrike(i)}
              >
                {out ? "Undo" : letter}
              </button>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}

function answerPreview(value: string) {
  if (parseBankNumber(value) === null) return null;
  const [top, bottom] = value
    .trim()
    .replaceAll("−", "-")
    .replace(/\s*\/\s*/g, "/")
    .replace(/^\+/, "")
    .split("/");
  if (bottom === undefined) return top;
  return top.startsWith("-") ? `-\\frac{${top.slice(1)}}{${bottom}}` : `\\frac{${top}}{${bottom}}`;
}

export function NumericEntry({
  id,
  value,
  onChange,
  onSubmit,
  result,
  readOnly,
  action,
  maxLength,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  result?: ChoiceState;
  readOnly?: boolean;
  action?: ReactNode;
  maxLength?: number;
}) {
  const preview = answerPreview(value);
  return (
    <div className={b.numeric} data-state={result}>
      <label htmlFor={id} className={b.answerLabel}>
        Your answer
        <span className={b.resultLabel} role="status">
          {result ? (result === "correct" ? "Correct" : "Incorrect") : ""}
        </span>
      </label>
      <div className={b.numericEntry} data-textbox>
        <span className={b.answerBadge} data-visible={!!result} aria-hidden="true">
          {result === "correct" ? <Check size={19} /> : <X size={19} />}
        </span>
        <input
          id={id}
          value={value}
          readOnly={readOnly}
          maxLength={maxLength}
          inputMode="text"
          autoComplete="off"
          placeholder="Answer…"
          aria-describedby={id + "-hint"}
          aria-invalid={result === "incorrect" || undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && value.trim() && onSubmit) {
              event.preventDefault();
              onSubmit();
            }
          }}
        />
        {action}
      </div>
      <div id={id + "-hint"} className={b.preview} data-checked={!!result} aria-hidden={!!result}>
        {preview !== null ? (
          <>
            <small>Answer preview</small>
            <MathExpression latex={preview} />
          </>
        ) : (
          <small>Fractions such as 3/2 are accepted</small>
        )}
      </div>
    </div>
  );
}

// Footer children are the bank's navigation, helpers and actions groups, plus a floating question list.
export function QuestionFooter({ children, inert }: { children: ReactNode; inert?: boolean }) {
  return (
    <footer className={b.questionFoot + " " + s.footer} inert={inert} data-bank-practice-footer>
      {children}
    </footer>
  );
}

type NavigatorItem = {
  id: string;
  label: string;
  status?: "new" | "answered" | "correct" | "incorrect";
  current: boolean;
  marked?: boolean;
  locked?: boolean;
};
export function QuestionNavigator({
  id,
  title,
  items,
  graded = true,
  review = true,
  triggerRef,
  onPick,
  onClose,
}: {
  id: string;
  title: string;
  items: NavigatorItem[];
  graded?: boolean;
  review?: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onPick: (index: number) => void;
  onClose: (returnFocus: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useLayoutEffect(() => {
    const current = panel.current?.querySelector<HTMLButtonElement>("[aria-current=step]");
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  }, []);
  useEffect(() => {
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !triggerRef.current?.contains(target)) close.current(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [triggerRef]);
  return (
    <div
      ref={panel}
      id={id}
      role="dialog"
      aria-label="Question navigator"
      className={b.navigator}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose(true);
        }
      }}
    >
      <header>
        <strong>{title}</strong>
        <button
          type="button"
          className={b.iconButton}
          onClick={() => onClose(true)}
          aria-label="Close question navigator"
        >
          <X size={18} />
        </button>
      </header>
      <NavigatorLegend graded={graded} review={review} />
      <ol className={b.navGrid}>
        {items.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              data-status={item.status}
              data-locked={item.locked}
              aria-current={item.current ? "step" : undefined}
              aria-label={item.label}
              onClick={() => onPick(index)}
            >
              {item.current && <MapPin className={b.navPin} size={14} aria-hidden="true" />}
              {index + 1}
              {item.marked && (
                <Bookmark className={b.navFlag} size={12} fill="currentColor" aria-hidden="true" />
              )}
              {item.locked && <LockKeyhole className={b.navFlag} size={11} aria-hidden="true" />}
              {item.status === "correct" && <Check className={b.navResult} size={11} aria-hidden="true" />}
              {item.status === "incorrect" && <X className={b.navResult} size={11} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
