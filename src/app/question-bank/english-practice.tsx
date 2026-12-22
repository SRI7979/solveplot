"use client";

import NavigatorLegend from "@/app/question-bank/navigator-legend";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PassageTable from "@/components/study/reading-table";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Highlighter,
  Lightbulb,
  NotebookPen,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { EnglishQuestion, ReadingProgress } from "@/content/english";
import { HighlightablePrompt, QuestionNotes } from "./bank-study-tools";
import b from "./bank-exercise.module.css";
import e from "./english.module.css";

type Props = {
  questions: EnglishQuestion[];
  index: number;
  progress: ReadingProgress;
  patch: (changes: ReadingProgress[string]) => void;
  onJump: (n: number) => void;
  onExit: () => void;
};
function Timer() {
  const [seconds, setSeconds] = useState(0);
  const [paused, pause] = useState(false);
  const [hidden, hide] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <div className={b.timer}>
      {!hidden && (
        <strong>
          {[Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":")}
        </strong>
      )}
      <div className={b.timerControls}>
        <button aria-label={paused ? "Resume timer" : "Pause timer"} onClick={() => pause(!paused)}>
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>
        <button onClick={() => hide(!hidden)}>{hidden ? "Show timer" : "Hide"}</button>
      </div>
    </div>
  );
}
export default function EnglishPractice({ questions, index, progress, patch, onJump, onExit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const help = useRef<HTMLElement>(null);
  const [panel, show] = useState("");
  const [highlight, setHighlight] = useState(false);
  const [answers, setAnswers] = useState<Record<string, { selection?: number; strikes?: number[] }>>({});
  const q = questions[index],
    entry = progress[q.id] ?? {},
    draft = answers[q.id];
  const selection = draft?.selection ?? entry.checked,
    strikes = draft?.strikes ?? [];
  const graded = entry.checked !== undefined && entry.checked === selection;
  function jump(n: number) {
    show("");
    onJump(n);
    body.current?.scrollTo(0, 0);
  }
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    if (panel) help.current?.scrollIntoView({ block: "nearest" });
  }, [panel]);
  const toggle = (title: string) => show(panel === title ? "" : title);
  return (
    <dialog
      className={b.practice}
      ref={dialog}
      aria-label="English practice"
      onCancel={(event) => {
        event.preventDefault();
        if (panel) show("");
        else onExit();
      }}
    >
      <div className={b.practiceMain}>
        <header className={b.practiceToolbar}>
          <div className={b.navigation}>
            <button className={b.exitButton} onClick={onExit} aria-label="Back to English">
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
            <div className={b.setTitle}>
              <strong>Reading and Writing</strong>
              <button className={b.directions} onClick={() => toggle("Directions")}>
                Directions <ChevronDown size={14} />
              </button>
            </div>
          </div>
          <Timer />
          <div className={b.tools}>
            <button
              className={b.quietButton}
              aria-label="Highlight passage"
              aria-pressed={highlight}
              onClick={() => setHighlight(!highlight)}
            >
              <Highlighter size={18} />
              <span>Highlight</span>
            </button>
            <button
              className={b.quietButton}
              aria-label="Notes"
              aria-pressed={panel === "Notes"}
              onClick={() => toggle("Notes")}
            >
              <NotebookPen size={18} />
              <span>Notes</span>
            </button>
          </div>
        </header>
        <div ref={body} className={b.practiceBody}>
          <article key={q.id} className={b.question + " " + e.split}>
            <section className={e.passage}>
              <span>
                {q.domain} · {q.skill}
              </span>
              <HighlightablePrompt
                className={b.prompt + " " + e.text}
                prompt={q.passage}
                marks={entry.marks ?? []}
                highlighting={highlight}
                onChange={(marks) => patch({ marks })}
              />
              {q.table && <PassageTable table={q.table} />}
              {highlight || entry.marks?.length ? (
                <button
                  className={b.textButton}
                  disabled={!entry.marks?.length}
                  onClick={() => patch({ marks: [] })}
                >
                  {entry.marks?.length ? "Clear highlights" : "Select text to highlight it"}
                </button>
              ) : null}
            </section>
            <div>
              <div className={b.questionTop}>
                <span className={b.questionNumber}>{index + 1}</span>
                <button
                  className={b.reviewButton}
                  aria-pressed={!!entry.review}
                  onClick={() => patch({ review: !entry.review })}
                >
                  <Bookmark size={17} fill={entry.review ? "currentColor" : "none"} />
                  {entry.review ? "Marked for review" : "Mark for review"}
                </button>
                <span className={b.difficulty}>{q.difficulty}</span>
              </div>
              <p className={b.prompt}>{q.prompt}</p>
              <fieldset className={b.choices}>
                <legend className={b.srOnly}>Choose an answer</legend>
                {q.choices.map((choice, i) => {
                  const letter = "ABCD"[i],
                    selected = selection === i,
                    out = strikes.includes(i);
                  const state = selected && graded ? (i === q.correct ? "correct" : "incorrect") : undefined;
                  return (
                    <div key={choice} className={b.choiceRow}>
                      <div className={b.choiceCard} data-state={state}>
                        <label className={b.choice} data-selected={selected} data-eliminated={out}>
                          <input
                            type="radio"
                            name="answer"
                            disabled={out}
                            checked={selected}
                            onChange={() => setAnswers({ ...answers, [q.id]: { selection: i, strikes } })}
                          />
                          <span className={b.choiceLetter}>
                            {state === "correct" ? <Check size={18} /> : state ? <X size={18} /> : letter}
                          </span>
                          <span className={b.choiceText}>{choice}</span>
                        </label>
                      </div>
                      <button
                        className={b.eliminate}
                        aria-pressed={out}
                        aria-label={(out ? "Restore " : "Cross out ") + letter}
                        disabled={selected}
                        onClick={() =>
                          setAnswers({
                            ...answers,
                            [q.id]: { selection, strikes: out ? strikes.filter((n) => n !== i) : [...strikes, i] },
                          })
                        }
                      >
                        {out ? "Undo" : letter}
                      </button>
                    </div>
                  );
                })}
              </fieldset>
              <div className={e.grade} role="status">
                {graded ? (
                  <strong data-correct={selection === q.correct}>
                    {selection === q.correct ? "Correct" : "Try another answer"}
                  </strong>
                ) : (
                  <button
                    className={b.primary}
                    disabled={selection === undefined}
                    onClick={() => {
                      const at = new Date().toISOString();
                      const previous = entry.checkedDays ?? (entry.firstAt ? [entry.firstAt.slice(0, 10)] : []);
                      patch({
                        checked: selection,
                        checkedDays: [...new Set([...previous, at.slice(0, 10)])],
                        missed:
                          entry.missed ||
                          (entry.checked !== undefined && entry.checked !== q.correct) ||
                          selection !== q.correct,
                        ...(entry.checked === undefined
                          ? { firstAt: at, firstCorrect: selection === q.correct }
                          : {}),
                      });
                    }}
                  >
                    Check answer
                  </button>
                )}
              </div>
              {panel && panel !== "Questions" && (
                <section ref={help} className={e.note} aria-label={panel}>
                  <div>
                    <strong>{panel}</strong>
                    <button aria-label="Close" className={b.iconButton} onClick={() => show("")}>
                      <X size={17} />
                    </button>
                  </div>
                  {panel === "Notes" ? (
                    <QuestionNotes
                      value={entry.notes ?? ""}
                      onChange={(notes) => patch({ notes })}
                      onDone={() => show("")}
                    />
                  ) : (
                    <p>
                      {panel === "Directions"
                        ? "Read the passage and select the best answer. Cross out choices using the letters on the right. You can return to a marked question using the question list."
                        : panel === "Hint"
                          ? q.hint
                          : "Answer " + "ABCD"[q.correct] + ". " + q.explanation}
                    </p>
                  )}
                </section>
              )}
            </div>
          </article>
        </div>
        <footer className={b.questionFoot}>
          <div className={b.footerNavigation}>
            <button
              className={b.stepButton}
              aria-label="Previous question"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              className={b.navigatorButton}
              aria-expanded={panel === "Questions"}
              onClick={() => toggle("Questions")}
            >
              {index + 1} of {questions.length}
              <ChevronDown size={16} />
            </button>
          </div>
          <div className={b.helpers}>
            <button className={b.quietButton} data-help="hint" onClick={() => toggle("Hint")}>
              <Lightbulb size={17} />
              Hint
            </button>
            <Link className={b.quietButton} data-help="tutor" href={"/tutor?english=" + q.id}>
              <Sparkles size={17} />
              Ask Tutor
            </Link>
            <button
              className={b.quietButton}
              data-help="solution"
              onClick={() => {
                if (entry.checked === undefined) patch({ revealed: true });
                toggle("Explanation");
              }}
            >
              <BookOpen size={17} />
              Explanation
            </button>
          </div>
          <div className={b.footerActions}>
            <button
              className={b.nextButton}
              onClick={() => (index + 1 === questions.length ? onExit() : jump(index + 1))}
            >
              {index + 1 === questions.length ? "Finish" : "Next"}
              <ArrowRight size={17} />
            </button>
          </div>
          {panel === "Questions" && (
            <div className={b.navigator}>
              <header>
                Questions
                <button className={b.iconButton} aria-label="Close" onClick={() => show("")}>
                  <X size={16} />
                </button>
              </header>
              <NavigatorLegend />
              <ol className={b.navGrid}>
                {questions.map((question, i) => {
                  const saved = progress[question.id];
                  const pick = answers[question.id]?.selection ?? saved?.checked;
                  const status = pick === undefined ? "new" : pick !== saved?.checked ? "answered"
                    : pick === question.correct ? "correct" : "incorrect";
                  const label = status === "new" ? "unanswered" : status === "answered" ? "answered, not checked" : status;
                  return (
                    <li key={question.id}>
                      <button
                        data-status={status}
                        aria-label={["Question " + (i + 1), label, saved?.review && "marked for review"].filter(Boolean).join(", ")}
                        aria-current={i === index ? "step" : undefined}
                        onClick={() => jump(i)}
                      >
                        {i + 1}
                        {saved?.review && <Bookmark className={b.navFlag} size={12} fill="currentColor" aria-hidden="true" />}
                        {status === "correct" && <Check className={b.navResult} size={11} aria-hidden="true" />}
                        {status === "incorrect" && <X className={b.navResult} size={11} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </footer>
      </div>
    </dialog>
  );
}
