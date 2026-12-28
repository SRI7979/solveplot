"use client";

import { Fragment, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Highlighter,
  RotateCcw,
  X,
} from "lucide-react";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { LearnTheme } from "@/components/learn-theme";
import { HintIcon } from "@/components/product-icons";
import { useStudyData } from "@/components/study/use-study-data";
import PassageTable from "@/components/study/reading-table";
import {
  englishUnits,
  englishHref,
  type EnglishExercise,
  type EnglishUnit,
} from "@/content/english-lessons";
import {
  readSlide,
  moveToSlide,
  checkAnswer,
  type EnglishProgress,
  type EnglishEntry,
  type EnglishAttempt,
  emptyEntry,
  progressKey,
  score,
  complete,
} from "./english-progress";
import { EnglishArt, EnglishExplorer, englishTitle } from "./english-visuals";
import LessonHelpModal from "./lesson-help-modal";
import s from "./lesson-reader.module.css";
import styles from "./english.module.css";

const subscribeToHydration = () => () => {};
const catalog = "/learn?path=english";
type Help = "hint" | "reason" | "solution";

export default function EnglishReader({
  slug,
  scope,
}: {
  slug: string;
  scope: string;
}) {
  const [progress, save] = useStudyData<EnglishProgress>(
    scope,
    progressKey,
    {},
  );
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [recap, setRecap] = useState(false);
  const [help, setHelp] = useState<Help | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const unit = englishUnits.find((item) => item.slug === slug)!;
  const saved = progress[slug] ?? emptyEntry;
  const restart = { ...emptyEntry, best: saved.best, firstTry: saved.firstTry };
  const entry = saved.finished && !recap ? restart : saved;
  const { answers } = entry;
  const { slide, total, intro, pick, index } = readSlide(unit, entry);
  const quiz = !intro && !pick;
  const q = unit.questions[index];
  const existing = answers[index] ?? {};
  const attempt =
    existing.checked && !existing.revealed && existing.choice !== q.correct
      ? { ...existing, checked: false, wrong: true, misses: 1 }
      : existing;
  const { choice, checked, wrong, phrase, misses = 0 } = attempt;
  const clue = q.activity?.target;
  const found = !!clue && phrase === clue;
  const canAdvance = intro || (pick ? found : checked);
  const failed = pick ? phrase && !found : quiz && wrong;
  const state =
    recap || (!intro && canAdvance) ? "correct" : failed ? "incorrect" : "idle";
  const phase = unit.checkpoint
    ? "Question " + (index + 1)
    : ["Explore", "Find the clue", "Guided practice", "Your turn"][slide];
  const title = intro ? englishTitle(slug) : pick ? q.activity!.task : q.prompt;
  const primaryLabel = canAdvance
    ? "Continue"
    : wrong
      ? "Try again"
      : "Check answer";

  function store(data: EnglishEntry) {
    const updatedAt = new Date().getTime();
    save((previous) => ({ ...previous, [slug]: { ...data, updatedAt } }));
  }
  function update(changes: EnglishAttempt) {
    const updated = answers.slice();
    updated[index] = { ...attempt, ...changes };
    store({ ...entry, answers: updated });
  }
  function move(position: number) {
    if (position === total) {
      store(complete(unit, entry));
      setRecap(true);
    } else {
      store(moveToSlide(unit, entry, position));
    }
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  function advance() {
    if (!hydrated) return;
    if (canAdvance) {
      move(slide + 1);
      return;
    }
    if (!quiz || choice === undefined) return;
    if (wrong) update({ wrong: false, choice: undefined });
    else update(checkAnswer(attempt, q.correct));
  }
  function retry() {
    setRecap(false);
    store(restart);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  return (
    <WorkspaceAppearance>
      <LearnTheme className={s.shell}>
        <header className={s.sessionHeader}>
          <Link prefetch={false}
            href={catalog}
            className={s.exit}
            aria-label="Save progress and exit lesson"
          >
            <X size={22} />
          </Link>
          <div className={s.progressArea}>
            <div
              className={s.progress}
              role="progressbar"
              aria-label={unit.title + " progress"}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={recap ? total : slide}
            >
              <span
                style={{ width: (recap ? 100 : (slide / total) * 100) + "%" }}
              />
            </div>
            <span className={s.slideCount}>
              {recap ? <Check size={18} /> : slide + 1 + " / " + total}
            </span>
          </div>
        </header>
        <main
          className={s.exercise}
          data-state={state}
          data-complete={recap}
          data-session={slug}
          data-testid="learning-session"
        >
          {state !== "idle" && !recap && (
            <span
              className={s.feedbackRipple}
              key={slide + "-" + misses + "-" + phrase}
              aria-hidden="true"
            />
          )}
          {recap && (
            <div className={s.completionRipple} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          )}
          <div className={s.lessonName}>
            <span>
              {unit.checkpoint ? "Section checkpoint" : "Reading and Writing"}
            </span>
            <span aria-hidden="true">/</span>
            {unit.title}
          </div>
          {slide > 0 && !recap && (
            <button
              type="button"
              className={s.previous}
              onClick={() => move(slide - 1)}
              aria-label="Previous slide"
            >
              <ArrowLeft size={19} />
            </button>
          )}
          <div className={s.content}>
            <section
              className={s.question + " " + styles.slide}
              key={recap ? "summary" : slide}
              aria-label="Lesson exercise"
            >
              {recap ? (
                <Summary
                  unit={unit}
                  entry={entry}
                  restart={retry}
                  heading={heading}
                />
              ) : (
                <>
                  <div className={s.questionHeading}>
                    <span className={s.phase}>{phase}</span>
                  </div>
                  <h1 tabIndex={-1} ref={heading}>
                    {title}
                  </h1>
                  {intro ? (
                    <>
                      <div className={s.teaching}>
                        <p>{unit.concept}</p>
                      </div>
                      <EnglishExplorer slug={unit.slug} />
                    </>
                  ) : (
                    <>
                      {pick && (
                        <div className={s.teaching}>
                          <p>
                            Choose the highlighted words that answer the
                            question.
                          </p>
                        </div>
                      )}
                      <Passage
                        question={q}
                        slug={slug}
                        clue={pick}
                        attempt={attempt}
                        disabled={!hydrated || found}
                        onPick={(text) => update({ phrase: text })}
                      />
                      {pick && phrase && (
                        <p className={s.note} role="status">
                          {found ? <Check size={16} /> : <HintIcon size={16} />}
                          {found ? q.activity!.reason : q.hint}
                        </p>
                      )}
                      {quiz && (
                        <fieldset
                          className={s.answers + " " + styles.answers}
                          disabled={!hydrated || checked}
                          data-count={q.choices.length}
                          data-long={q.choices.some((c) => c.length > 50)}
                        >
                          <legend className={s.srOnly}>{q.prompt}</legend>
                          {q.choices.map((text, i) => {
                            const correct = checked && i === q.correct;
                            return (
                              <label
                                key={i}
                                data-selected={choice === i || correct}
                                data-correct={correct}
                                data-wrong={
                                  (wrong || checked) && choice === i && !correct
                                }
                              >
                                <input
                                  type="radio"
                                  name={unit.slug + "-" + index}
                                  checked={choice === i}
                                  value={i}
                                  onChange={() =>
                                    update({ choice: i, wrong: false })
                                  }
                                  aria-describedby={
                                    checked || wrong
                                      ? "lesson-feedback"
                                      : undefined
                                  }
                                />
                                <span className={s.answerKey}>
                                  {correct ? (
                                    <Check size={16} />
                                  ) : (
                                    String.fromCharCode(65 + i)
                                  )}
                                </span>
                                <span>{text}</span>
                              </label>
                            );
                          })}
                        </fieldset>
                      )}
                    </>
                  )}
                </>
              )}
            </section>
          </div>
          <footer className={s.footer}>
            <div
              className={s.feedback}
              id="lesson-feedback"
              role="status"
              aria-live="polite"
            >
              {!recap && quiz && (checked || wrong) && (
                <div className={s.feedbackHeading}>
                  <span>{checked ? <Check size={19} /> : <X size={19} />}</span>
                  <strong>
                    {attempt.revealed
                      ? "Reviewed with help"
                      : checked
                        ? "That’s right!"
                        : "Give it another try"}
                  </strong>
                </div>
              )}
            </div>
            <div className={s.actions}>
              {!recap && quiz && (checked || misses >= 2) && (
                <button
                  type="button"
                  className={s.secondary}
                  aria-haspopup="dialog"
                  onClick={() => {
                    if (!checked)
                      update({
                        checked: true,
                        wrong: false,
                        assisted: true,
                        revealed: true,
                      });
                    setHelp(checked ? "reason" : "solution");
                  }}
                >
                  <span>
                    {checked ? "Why?" : "Show me how"}
                    <CircleHelp size={16} />
                  </span>
                </button>
              )}
              {!recap && quiz && !checked && misses < 2 && (
                <button
                  type="button"
                  className={s.hintButton}
                  aria-haspopup="dialog"
                  onClick={() => {
                    update({ assisted: true, hint: true });
                    setHelp("hint");
                  }}
                >
                  <HintIcon size={18} />
                  <span>Get a hint</span>
                </button>
              )}
              {!recap && pick && !found && (
                <button
                  type="button"
                  className={s.hintButton}
                  disabled={!hydrated}
                  onClick={() => update({ phrase: clue, assisted: true })}
                >
                  <Highlighter size={18} />
                  Show clue
                </button>
              )}
              {recap ? (
                <Link prefetch={false} className={s.primary} href={catalog}>
                  <span>
                    Back to lessons
                    <ArrowRight size={18} />
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  className={s.primary}
                  disabled={
                    !hydrated ||
                    (pick && !found) ||
                    (quiz && !checked && choice === undefined)
                  }
                  onClick={advance}
                >
                  <span>
                    {pick ? "Continue" : primaryLabel}
                    {canAdvance && <ArrowRight size={18} />}
                  </span>
                </button>
              )}
            </div>
          </footer>
        </main>
        {help && (
          <LessonHelpModal
            title={
              help === "hint"
                ? "Hint"
                : help === "solution"
                  ? "Worked solution"
                  : "Explanation"
            }
            hint={help === "hint"}
            onClose={() => setHelp(null)}
          >
            {help === "hint" ? (
              <p>{q.hint}</p>
            ) : (
              <>
                <p>
                  <strong>{q.choices[q.correct]}</strong>
                </p>
                <p>{q.explanation}</p>
              </>
            )}
          </LessonHelpModal>
        )}
      </LearnTheme>
    </WorkspaceAppearance>
  );
}

function Passage({
  question: q,
  slug,
  clue,
  attempt,
  disabled,
  onPick,
}: {
  question: EnglishExercise;
  slug: string;
  clue: boolean;
  attempt: EnglishAttempt;
  disabled: boolean;
  onPick: (text: string) => void;
}) {
  const [marked, setMarked] = useState<number[]>([]);
  const [annotate, setAnnotate] = useState(false);
  const activity = q.activity;
  const found = activity && attempt.phrase === activity.target;
  const chunks = q.passage.split(/(?<=[.!?])(?=\s)|(?=\n•|\nText [12])/);
  const labels = activity?.phrases
    .slice()
    .sort((a, b) => q.passage.indexOf(a) - q.passage.indexOf(b));
  const before = activity && q.passage.split(activity.target);
  return (
    <div className={styles.reading}>
      {activity && (
        <div className={styles.preview}>
          <EnglishArt slug={slug} />
        </div>
      )}
      <div className={styles.excerpt}>
        {!activity && (
          <div className={styles.tools}>
            <span>
              {q.table
                ? "Passage and data"
                : q.passage.includes("•")
                  ? "Student notes"
                  : q.passage.startsWith("Text 1")
                    ? "Paired texts"
                    : "Passage"}
            </span>
            {chunks.length > 1 && (
              <button
                type="button"
                aria-pressed={annotate}
                onClick={() => setAnnotate(!annotate)}
              >
                <Highlighter size={14} />
                {annotate ? "Done" : "Highlight"}
              </button>
            )}
          </div>
        )}
        {q.table && (
          <div className={s.tableVisual}>
            <div>
              <PassageTable table={q.table} />
            </div>
          </div>
        )}
        <p className={styles.passage} data-interactive={clue}>
          {clue && activity && labels ? (
            labels.map((phrase, i) => {
              const start = i
                ? q.passage.indexOf(labels[i - 1]) + labels[i - 1].length
                : 0;
              const at = q.passage.indexOf(phrase);
              return (
                <Fragment key={phrase}>
                  {q.passage.slice(start, at)}
                  <button
                    type="button"
                    className={styles.phrase}
                    disabled={disabled}
                    onClick={() => onPick(phrase)}
                    aria-pressed={attempt.phrase === phrase}
                    data-correct={found}
                  >
                    {phrase}
                  </button>
                  {i === labels.length - 1 &&
                    q.passage.slice(at + phrase.length)}
                </Fragment>
              );
            })
          ) : activity && before ? (
            <>
              {before[0]}
              <mark>{activity.target}</mark>
              {before[1]}
            </>
          ) : (
            chunks.map((chunk, i) => {
              const selected = marked.includes(i);
              const text = chunk
                .trim()
                .split(/(_{4,}|^Text [12])/g)
                .map((part, j) =>
                  part.startsWith("___") ? (
                    <span key={j} className={styles.blank}>
                      ______
                    </span>
                  ) : part.match(/^Text [12]$/) ? (
                    <strong key={j}>{part}</strong>
                  ) : (
                    part
                  ),
                );
              return (
                <Fragment key={i}>
                  {chunk.match(/^\s*/)?.[0]}
                  {annotate ? (
                    <button
                      className={styles.sentence}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setMarked(
                          selected
                            ? marked.filter((n) => n !== i)
                            : [...marked, i],
                        )
                      }
                    >
                      {text}
                    </button>
                  ) : selected ? (
                    <mark>{text}</mark>
                  ) : (
                    text
                  )}
                </Fragment>
              );
            })
          )}
        </p>
        {annotate && (
          <small className={styles.annotation}>
            Select a sentence to add or remove a highlight.
          </small>
        )}
      </div>
    </div>
  );
}

function Summary({
  unit,
  entry,
  restart,
  heading,
}: {
  unit: EnglishUnit;
  entry: EnglishEntry;
  restart: () => void;
  heading: React.Ref<HTMLHeadingElement>;
}) {
  const next = englishUnits[englishUnits.indexOf(unit) + 1];
  const count = unit.questions.length;
  return (
    <div className={s.completion} data-testid="lesson-complete">
      <div className={s.completionSymbol} aria-hidden="true">
        <span className={s.completionMedallion}>
          <Check size={52} strokeWidth={2.7} />
        </span>
        <i />
        <i />
        <i />
      </div>
      <p className={s.completionLesson}>{unit.title}</p>
      <h1 ref={heading} tabIndex={-1}>
        {unit.checkpoint ? "Checkpoint complete" : "Lesson complete"}
      </h1>
      <dl className={s.completionStats}>
        <div>
          <dt>Exercises finished</dt>
          <dd>
            {count}
            <span> / {count}</span>
          </dd>
        </div>
        <div>
          <dt>First try, no hints</dt>
          <dd>
            {score(unit, entry, true)}
            <span> / {count}</span>
          </dd>
        </div>
        <div>
          <dt>Hints used</dt>
          <dd>{entry.answers.filter((a) => a.assisted).length}</dd>
        </div>
      </dl>
      {unit.concept && (
        <ul className={s.takeaways}>
          <li>
            <Check size={18} />
            <span>{unit.concept}</span>
          </li>
        </ul>
      )}
      {unit.questions.map((q, i) => {
        const attempt = entry.answers[i];
        const correct =
          attempt.choice === q.correct && !attempt.misses && !attempt.revealed;
        return (
          <details key={q.passage} className={styles.review}>
            <summary>
              <span data-correct={correct}>
                {correct ? <Check size={16} /> : <RotateCcw size={16} />}
              </span>
              {i + 1}. {q.prompt}
            </summary>
            <p className={styles.passage}>{q.passage}</p>
            {q.table && <PassageTable table={q.table} />}
            <p>
              Correct answer · <strong>{q.choices[q.correct]}</strong>
            </p>
            <p>{q.explanation}</p>
          </details>
        );
      })}
      <Link prefetch={false}
        className={s.nextLesson}
        href={next ? englishHref(next) : "/question-bank?subject=english"}
      >
        <span>
          {next?.checkpoint ? "Put it together" : "Up next"}
          <strong>{next?.title ?? "English question bank"}</strong>
        </span>
        <ArrowRight size={22} />
      </Link>
      <button type="button" className={s.textButton} onClick={restart}>
        <RotateCcw size={16} />
        {unit.checkpoint
          ? "Try this checkpoint again"
          : "Practice this lesson again"}
      </button>
    </div>
  );
}
