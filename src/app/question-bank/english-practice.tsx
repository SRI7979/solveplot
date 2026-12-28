"use client";

import { RemixButton } from "@/components/study/remix-button";
import { readingItems } from "@/lib/study-tools";
import { useStudyData } from "@/components/study/use-study-data";
import {
  AnswerAction,
  PracticeTimer,
  QuestionCard,
  QuestionChoices,
  QuestionFooter,
  QuestionNavigator,
  QuestionToolbar,
} from "@/components/study/question-layout";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import PassageTable from "@/components/study/reading-table";
import { ArrowLeft, ArrowRight, Check, ChevronUp, X } from "lucide-react";
import { HintIcon, HighlightIcon, NotesIcon, SolutionIcon, SolvePlotTutorIcon } from "./bank-icons";
import type { EnglishQuestion, ReadingProgress } from "@/content/english";
import { HighlightablePrompt, QuestionNotes } from "./bank-study-tools";
import b from "./bank-exercise.module.css";
import e from "./english.module.css";

type Props = {
  scope: string;
  questions: EnglishQuestion[];
  index: number;
  progress: ReadingProgress;
  patch: (changes: ReadingProgress[string]) => void;
  onJump: (n: number) => void;
  onExit: () => void;
};
export default function EnglishPractice({ scope, questions, index, progress, patch, onJump, onExit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const help = useRef<HTMLElement>(null);
  const [panel, show] = useState("");
  const [highlight, setHighlight] = useState(false);
  const [crossOut, setCrossOut] = useState(false);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const navId = useId();
  // Tutor opens a separate route. Keep ungraded choices independent of checked progress on return.
  const [answers, setAnswers] = useStudyData<Record<string, { selection?: number; strikes?: number[] }>>(
    scope,
    "reading-drafts",
    {},
  );
  const q = questions[index],
    entry = progress[q.id] ?? {},
    draft = answers[q.id];
  const selection = draft?.selection ?? entry.checked,
    strikes = draft?.strikes ?? [];
  const graded = entry.checked !== undefined && entry.checked === selection;
  function check() {
    if (selection === undefined) return;
    const at = new Date().toISOString();
    const priorChecks =
      entry.checks ??
      (entry.checked !== undefined && entry.firstAt && entry.firstCorrect === (entry.checked === q.correct)
        ? [{ at: entry.firstAt, choice: entry.checked }]
        : []);
    const previous = entry.checkedDays ?? (entry.firstAt ? [entry.firstAt.slice(0, 10)] : []);
    patch({
      checked: selection,
      lastAt: at,
      checks: [...priorChecks, { at, choice: selection }].slice(-120),
      checkedDays: [...new Set([...previous, at.slice(0, 10)])],
      missed:
        entry.missed || (entry.checked !== undefined && entry.checked !== q.correct) || selection !== q.correct,
      ...(entry.checked === undefined ? { firstAt: at, firstCorrect: selection === q.correct } : {}),
    });
  }
  function toggleSolution() {
    if (entry.checked === undefined) patch({ revealed: true });
    toggle("Explanation");
  }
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
        <QuestionToolbar
          title="Reading and Writing"
          directions={() => toggle("Directions")}
          progress={(index + 1) / questions.length}
          exit={
            <button className={b.exitButton} onClick={onExit} aria-label="Back to English">
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
          }
          timer={<PracticeTimer />}
          tools={
            <div className={b.tools}>
              <button
                className={b.quietButton}
                aria-label="Highlight passage"
                aria-pressed={highlight}
                onClick={() => setHighlight(!highlight)}
              >
                <HighlightIcon size={18} />
                <span>Highlight</span>
              </button>
              <button
                className={b.quietButton}
                aria-label="Notes"
                aria-pressed={panel === "Notes"}
                onClick={() => toggle("Notes")}
              >
                <NotesIcon size={18} />
                <span>Notes</span>
              </button>
            </div>
          }
        />
        <div ref={body} className={b.practiceBody}>
          <QuestionCard
            key={q.id}
            number={index + 1}
            skill={q.skill}
            difficulty={q.difficulty}
            review={{ marked: !!entry.review, toggle: () => patch({ review: !entry.review }) }}
            crossOut={crossOut}
            onCrossOut={() => setCrossOut(!crossOut)}
            passageTitle={q.domain}
            flash={graded && selection === q.correct}
            passage={
              <>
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
              </>
            }
          >
            <p className={b.prompt}>{q.prompt}</p>
            <QuestionChoices
              choices={q.choices}
              action={
                <AnswerAction
                  checked={graded}
                  showing={panel === "Explanation"}
                  onCheck={check}
                  onExplain={toggleSolution}
                />
              }
              selected={selection ?? -1}
              hidden={strikes}
              protectSelection
              onPick={(i) => setAnswers({ ...answers, [q.id]: { selection: i, strikes } })}
              stateOf={(_, i) =>
                i === q.correct && panel === "Explanation"
                  ? "correct"
                  : i === selection && graded
                    ? i === q.correct
                      ? "correct"
                      : "incorrect"
                    : undefined
              }
              onStrike={
                crossOut
                  ? (i) =>
                      setAnswers({
                        ...answers,
                        [q.id]: {
                          selection,
                          strikes: strikes.includes(i) ? strikes.filter((n) => n !== i) : [...strikes, i],
                        },
                      })
                  : undefined
              }
            />
            <div className={b.feedback} aria-live="polite">
              {graded && (
                <span data-correct={selection === q.correct}>
                  {selection === q.correct ? (
                    <>
                      <Check size={16} />
                      Correct
                    </>
                  ) : (
                    <>
                      <X size={16} />
                      Try another answer
                    </>
                  )}
                </span>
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
          </QuestionCard>
        </div>
        <QuestionFooter>
          <div className={b.footerNavigation}>
            <button
              className={b.stepButton}
              aria-label="Previous question"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <ArrowLeft size={18} />
              <span>Previous</span>
            </button>
            <button
              ref={navTrigger}
              aria-controls={panel === "Questions" ? navId : undefined}
              className={b.navigatorButton}
              aria-expanded={panel === "Questions"}
              onClick={() => toggle("Questions")}
            >
              <span>
                <span className={b.navLabel}>Question </span>
                {index + 1} of {questions.length}
              </span>
              <ChevronUp size={16} className={b.navChevron} />
            </button>
          </div>
          <div className={b.helpers} data-question-help aria-label="Question help">
            <button className={b.quietButton} data-help="hint" onClick={() => toggle("Hint")}>
              <HintIcon size={19} />
              Hint
            </button>
            <Link prefetch={false} className={b.quietButton} data-help="tutor" href={"/tutor?english=" + q.id}>
              <SolvePlotTutorIcon size={19} />
              Ask AI
            </Link>
            <RemixButton className={b.quietButton} item={readingItems.find((item) => item.id === q.id)!} />
            <button
              className={b.quietButton}
              data-help="solution"
              aria-expanded={panel === "Explanation"}
              onClick={toggleSolution}
            >
              <SolutionIcon size={19} />
              <span>{panel === "Explanation" ? "Hide solution" : "Solution"}</span>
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
            <QuestionNavigator
              id={navId}
              title="Questions in this set"
              triggerRef={navTrigger}
              onClose={(restore) => {
                show("");
                if (restore) navTrigger.current?.focus();
              }}
              onPick={jump}
              items={questions.map((question, i) => {
                const saved = progress[question.id];
                const pick = answers[question.id]?.selection ?? saved?.checked;
                const status =
                  pick === undefined
                    ? "new"
                    : pick !== saved?.checked
                      ? "answered"
                      : pick === question.correct
                        ? "correct"
                        : "incorrect";
                const label =
                  status === "new" ? "unanswered" : status === "answered" ? "answered, not checked" : status;
                return {
                  id: question.id,
                  status,
                  current: i === index,
                  marked: saved?.review,
                  label: [
                    "Question " + (i + 1),
                    i === index && "current",
                    label,
                    saved?.review && "marked for review",
                  ]
                    .filter(Boolean)
                    .join(", "),
                };
              })}
            />
          )}
        </QuestionFooter>
      </div>
    </dialog>
  );
}
