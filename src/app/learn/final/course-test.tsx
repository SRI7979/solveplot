"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Bookmark, ChevronDown, CircleCheck, CircleX, RotateCcw } from "lucide-react";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import { useStudyData } from "@/components/study/use-study-data";
import { Session } from "@/components/study/practice-tools";
import ReviewQuestion from "@/components/study/review-question";
import MathText from "@/components/math-text";
import { gradeBankAnswer } from "@/lib/question-bank-answer";
import type { Item } from "@/lib/study-tools";
import { finalKey, finalTracks, type FinalTrack, type FinalRecord } from "./finals";
import s from "@/components/study/study.module.css";
import f from "./final.module.css";

export default function CourseTest({
  scope,
  track,
  questions,
}: {
  scope: string;
  track: FinalTrack;
  questions: (Item & { href: string })[];
}) {
  const [active, start] = useState(false);
  const [history, save] = useStudyData<FinalRecord>(scope, finalKey(track), {});
  const [partial, setPartial] = useState<FinalRecord["last"]>();
  const answers = partial ?? history.last ?? [];
  const rows = questions.flatMap((item, i) => {
    const row = answers.find((a) => a.id === item.id);
    return row ? [{ item, n: i + 1, ...row, correct: gradeBankAnswer(item, row.given) }] : [];
  });
  const total = questions.length;
  const correct = rows.filter((r) => r.correct).length;
  const title = finalTracks[track] + " final";
  const text = (v: string) => (track === "english" ? v : <MathText>{v}</MathText>);
  return (
    <>
      <WorkspaceBanner
        scene="learn"
        title={title}
        description={
          rows.length
            ? (partial ? "Partial review · " : "Last result · ") +
              correct +
              " of " +
              rows.length +
              " correct" +
              (history.best !== undefined ? " · Best " + history.best + " / " + total : "")
            : total + " questions across the course · No time limit"
        }
      >
        <button type="button" onClick={() => start(true)}>
          {rows.length ? (
            <>
              <RotateCcw size={16} />
              Retake test
            </>
          ) : (
            <>
              Start test <ArrowRight size={16} />
            </>
          )}
        </button>
        <Link prefetch={false} href={"/learn?path=" + track}>
          Back to lessons <BookOpen size={16} />
        </Link>
      </WorkspaceBanner>
      <section className={s.page + " " + s.collection + " " + s.stack}>
        {rows.length ? (
          <>
            <div className={s.spread}>
              <h2>Review your answers</h2>
              <span className={s.muted}>
                {partial
                  ? "Finish all " + total + " questions to save a score"
                  : "Latest test result"}
              </span>
            </div>
            <div className={f.review}>
              {rows.map(({ item, n, correct, given, marked }) => (
                <details key={item.id} className={f.entry}>
                  <summary>
                    <span className={f.score} data-correct={correct}>
                      {correct ? <CircleCheck size={18} /> : <CircleX size={18} />}
                      <span>{n}</span>
                      <span className={f.hidden}>{correct ? "Correct" : "Incorrect"}</span>
                    </span>
                    <strong>{item.skill}</strong>
                    {marked && <Bookmark aria-label="Marked for review" size={16} fill="currentColor" />}
                    <ChevronDown size={18} />
                  </summary>
                  <div className={f.detail}>
                    <ReviewQuestion item={item} given={given} number={n} />
                    <div className={f.explain}>
                      {!correct && (
                        <p>
                          <strong>Your answer</strong> {text(given)}
                        </p>
                      )}
                      <p>
                        <strong>Correct answer</strong> {text(item.answer)}
                      </p>
                      <p>{text(item.why)}</p>
                      <Link prefetch={false} className={s.pill} href={item.href}>
                        <BookOpen size={16} />
                        Review lesson
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </>
        ) : (
          <div className={s.panel + " " + s.stack}>
            <h2>Before you start</h2>
            <p>
              {track === "english"
                ? "Read each passage and select the best answer. Highlight details to keep track of the evidence."
                : "Use the calculator and reference sheet as needed. Some questions ask you to enter a number or fraction."}
            </p>
            <p>
              Next submits your answer. To skip a question, open the question list and pick another number.
              You can revisit a submitted answer but can’t change it.
            </p>
            <p>
              Finish in one sitting to save your score. Afterward you can check each solution and jump back to
              the lesson that covers it.
            </p>
          </div>
        )}
      </section>
      {active && (
        <Session
          scope={scope}
          pool={questions}
          finalTitle={title}
          round={{ tool: "sets", seconds: 0, questions }}
          record={() => {}}
          finish={(review) => {
            start(false);
            if (!review) return;
            const last = review.answers.map(({ id, given, marked }) => ({ id, given: given ?? "", marked }));
            if (last.length < total) {
              setPartial(last);
              return;
            }
            setPartial(undefined);
            save((prev) => ({ last, best: Math.max(prev.best ?? 0, review.score.right) }));
          }}
        />
      )}
    </>
  );
}
