"use client";

import {usePreview} from "../plan-simulation";
import {locked} from "@/lib/billing/preview-gates";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties } from "react";
import {
  ChartSpline,
  Route,
  Search,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleX,
  Clock3,
  Flame,
  Layers,
  ListChecks,
  RotateCcw,
  Shuffle,
  Signal,
  Star,
  Zap,
  Sparkles,
  Target,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import { BankCalculatorPanel, BankCalculatorSkeleton } from "@/app/question-bank/bank-calculator-panel";
import {
  BankStudyToolbar,
  HighlightablePrompt,
  MathReference,
  QuestionNotes,
} from "@/app/question-bank/bank-study-tools";
import {
  HintIcon,
  HighlightIcon,
  NotesIcon,
  SolutionIcon,
  SolvePlotTutorIcon,
} from "@/app/question-bank/bank-icons";
import {
  PracticeTimer,
  NumericEntry,
  QuestionCard,
  QuestionChoices,
  QuestionFooter,
  QuestionNavigator,
  QuestionToolbar,
} from "./question-layout";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import { filterIcons } from "@/components/cloud/study-icons";
import StudyMenu from "@/components/cloud/StudyMenu";
import DifficultyMeter from "@/app/question-bank/difficulty-meter";
import MathText from "@/components/math-text";
import type { CalculatorDock } from "@/lib/calculator-layout";
import { gradeBankAnswer, parseBankNumber } from "@/lib/question-bank-answer";
import {
  defaultRush,
  rushOptions,
  rushStars,
  secondModule,
  shuffle,
  summarize,
  tools,
  type Score,
  type Item,
  type Result,
} from "@/lib/study-tools";
import PassageTable from "./reading-table";
import StudyCard from "./study-card";
import { RemixButton } from "./remix-button";
import AskCoach from "./ask-coach";
import { tutorDraft } from "@/lib/practice-insights";
import { StudyBuddy, StudyIntro } from "./study-buddy";
import { useStudyData } from "./use-study-data";
import b from "@/app/question-bank/bank-exercise.module.css";
import ReviewQuestion from "./review-question";
import s from "./study.module.css";
import p from "./practice-tools.module.css";

const DesmosCalculator = dynamic(() => import("@/components/desmos-calculator"), {
  ssr: false,
  loading: () => <BankCalculatorSkeleton />,
});
const EMPTY_ROWS: { latex: string; purpose: string }[] = [];
const subjects = ["English", "Math"] as const;
type Tool = "rush" | "challenge" | "sets" | "adaptive";
type Props = {
  scope: string;
  tool: Tool;
  pool: Item[];
  events: Result[];
  record: (result: Result) => void;
  startId?: string;
};
type Round = { questions: Item[]; seconds: number; level?: string; tool: Tool };
type Review = {
  score: Score;
  answers: (Result & { number: number; marked?: boolean })[];
  expired: boolean;
  tool: Tool;
};
function streaks(answers: Result[]) {
  let current = 0,
    best = 0,
    right = 0;
  for (const answer of answers) {
    if (answer.correct) {
      right++;
      current++;
      best = Math.max(current, best);
    } else current = 0;
  }
  return { current, best, right };
}
// Respect the shuffled order within each skill. Offer one of each skill before repeating.
function interleave(items: Item[]) {
  const bySkill = new Map<string, Item[]>();
  for (const item of items) {
    const group = bySkill.get(item.skill);
    if (group) group.push(item);
    else bySkill.set(item.skill, [item]);
  }
  const ordered: Item[] = [];
  for (let i = 0; ordered.length < items.length; i++) {
    for (const group of bySkill.values()) if (group[i]) ordered.push(group[i]);
  }
  return ordered;
}
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function questionCount(total: number) {
  return total + " question" + (total === 1 ? "" : "s");
}
function text(q: Item, value: string) {
  // Generated variants contain currency symbols, not LaTeX delimiters.
  return q.subject === "Math" && !q.id.startsWith("variant-") ? <MathText>{value}</MathText> : value;
}
function tutor(prompt: string) {
  return "/tutor?prompt=" + encodeURIComponent(prompt);
}
function Selector({
  label,
  value,
  values,
  icon,
  onSelect,
}: {
  label: string;
  value: string;
  values: string[];
  icon: LucideIcon;
  onSelect: (value: string) => void;
}) {
  return (
    <StudyMenu
      label={label}
      displayLabel={value}
      value={value}
      options={values.map((value) => ({ value, icon: filterIcons[value] ?? icon }))}
      onSelect={onSelect}
    />
  );
}

const rushSteps = [
  {
    icon: Clock3,
    title: "Race the clock",
    body: "Beat your target time for three stars. You can still earn one or two if you take longer.",
  },
  {
    icon: Flame,
    title: "Build a streak",
    body: "Check your answer for instant feedback. Each correct answer keeps your streak going.",
  },
  {
    icon: RotateCcw,
    title: "Review your run",
    body: "Check the explanations and retry missed questions without a timer.",
  },
];
const adaptiveSteps = [
  {
    icon: Layers,
    title: "Start with six",
    body: "Try a mix of easy, medium and hard questions at your own pace.",
  },
  {
    icon: Route,
    title: "Get a second module",
    body: "Four or more correct answers unlock a harder set. Otherwise, practice the basics.",
  },
  {
    icon: ListChecks,
    title: "Compare your results",
    body: "Check both module scores, then work through any questions you missed.",
  },
];

function SkillMark({ q }: { q: Item }) {
  const Icon = filterIcons[q.skill] ?? filterIcons[q.subject];
  return (
    <span className={p.tile} data-subject={q.subject}>
      <Icon size={20} aria-hidden />
    </span>
  );
}
function Level({ difficulty }: { difficulty: string }) {
  return (
    <span className={p.level} data-level={difficulty}>
      {difficulty === "Easy" || difficulty === "Medium" || difficulty === "Hard" ? (
        <DifficultyMeter difficulty={difficulty} />
      ) : (
        difficulty
      )}
    </span>
  );
}

const challengeSteps = [
  {
    icon: Target,
    title: "Choose a skill",
    body: "Focus on one topic or mix skills from across the subject.",
  },
  {
    icon: Clock3,
    title: "Set the pace",
    body: "Start untimed to work out a method. Add a time limit when you’re ready.",
  },
  {
    icon: Shuffle,
    title: "Remix a question",
    body: "Try the same skill with a different problem, then return to your original answer.",
  },
];
function Guide({ tool }: { tool: Exclude<Tool, "sets"> }) {
  return (
    <section className={p.frame}>
      <div className={p.bar}>
        <h3>How it works</h3>
      </div>
      <div className={p.steps}>
        {(tool === "rush" ? rushSteps : tool === "challenge" ? challengeSteps : adaptiveSteps).map(
          ({ icon: Icon, title, body }) => (
            <div className={p.step} key={title}>
              <span className={p.tile}>
                <Icon size={20} aria-hidden />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{body}</p>
              </div>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
function RoundIntro({ tool }: { tool: Exclude<Tool, "sets"> }) {
  if (tool === "challenge")
    return (
      <StudyIntro pose="challenge" title="Ready for the hardest questions?">
        Choose a subject to browse hard questions. Try one at a time or time a full set.
      </StudyIntro>
    );
  if (tool === "adaptive")
    return (
      <StudyIntro pose="adaptive" title="Find your level">
        Try 12 questions at your own pace. Your first six answers shape the second half.
      </StudyIntro>
    );
  return (
    <StudyIntro pose="rush" title="How many can you get right?">
      Choose a subject, then set your pace. Check each answer as you go.
    </StudyIntro>
  );
}

function SubjectCards({
  rushPool,
  scores = [],
  challenge,
  launch,
}: {
  rushPool?: Item[];
  scores?: Score[];
  challenge?: Item[];
  launch: (subject: Item["subject"]) => void;
}) {
  const isRush = !!rushPool;
  return (
    <div className={s.cards}>
      {subjects.map((subject) => {
        const scene = subject === "Math" ? "math" : "english";
        const available = (rushPool ?? challenge)?.filter((q) => q.subject === subject).length;
        const previous = scores.filter(
          (score) => score.subject === subject && (isRush || score.total === 12),
        );
        const best = Math.max(0, ...previous.map((score) => score.right));
        return (
          <StudyCard
            key={subject}
            scene={scene}
            disabled={available === 0}
            action={challenge ? "Open" : isRush ? "Start rush" : "Start practice"}
            onClick={() => launch(subject)}
          >
            <span className={p.meta}>
              {available !== undefined ? (
                <>
                  {questionCount(available)}
                  {previous.length > 0 && (
                    <>
                      <span>·</span> <Trophy size={15} /> Best {best}
                    </>
                  )}
                </>
              ) : previous.length ? (
                <>
                  <Trophy size={16} />
                  Best score · {best}
                  /12
                </>
              ) : (
                <>
                  <Layers size={16} />2 modules
                </>
              )}
            </span>
          </StudyCard>
        );
      })}
    </div>
  );
}

function RushSetup({
  subject,
  questions,
  events,
  seconds,
  level,
  close,
  start,
}: {
  subject: Item["subject"];
  questions: Item[];
  events: Result[];
  seconds: number;
  level: string;
  close: () => void;
  start: (questions: Item[]) => void;
}) {
  const dialog = useDialog();
  const [skill, setSkill] = useState("All skills");
  const [length, setLength] = useState(10);
  const [skip, setSkip] = useState(false);
  const seen = new Set(events.map((e) => e.id));
  const skills = Array.from(new Set(questions.map((q) => q.skill))).sort();
  const matches = questions.filter(
    (q) => (skill === "All skills" || q.skill === skill) && (!skip || !seen.has(q.id)),
  );
  const count = Math.min(length, matches.length);
  const options = [5, 10, 20].filter((n) => n < matches.length).concat(matches.length);
  const pace = count ? seconds / count : 0;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="rush-title"
      className={b.modal + " " + p.rushSetup}
      onCancel={close}
    >
      <header>
        <h2 id="rush-title">
          <Zap size={22} className={p.flame} /> {subject === "English" ? "Reading & Writing" : "Math"} rush
        </h2>
        <button type="button" className={b.iconButton} aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <div className={p.setupRows}>
        <div>
          <strong>Topic</strong>
          <Selector
            label="Skill"
            value={skill}
            values={["All skills", ...skills]}
            icon={Target}
            onSelect={setSkill}
          />
        </div>
        <label>
          <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
          Skip questions I’ve answered
        </label>
        {count > 0 ? (
          <>
            <div>
              <strong>Questions</strong>
              <div
                className={s.switcher + " " + p.duration}
                data-slide-track=""
                role="group"
                aria-label="Number of questions"
              >
                {options.map((n) => (
                  <button
                    type="button"
                    key={n}
                    aria-pressed={n === count}
                    onClick={() => setLength(n === matches.length ? Infinity : n)}
                  >
                    {n === matches.length ? "All (" + n + ")" : n}
                  </button>
                ))}
              </div>
            </div>
            <div className={p.target} role="status">
              <Clock3 size={20} />
              <span>
                <strong>
                  {questionCount(count)} · {seconds / 60} min · {level}
                </strong>
                <span>
                  {Math.floor(pace)}s or less for three stars, up to {Math.floor(pace * 1.5)}s for two. Every
                  correct answer earns at least one star.
                </span>
              </span>
            </div>
          </>
        ) : (
          <p role="status">No unseen questions here. Try another skill or include answered questions.</p>
        )}
        <button
          disabled={!count}
          className={s.action}
          onClick={() => start(interleave(shuffle(matches)).slice(0, count))}
        >
          Start rush <ArrowRight size={16} />
        </button>
      </div>
    </dialog>
  );
}

export default function PracticeTools({ scope, tool, pool, events, record, startId }: Props) {
  const [scores, setScores] = useStudyData<Score[]>(scope, "scores-" + tool, []);
  const reviewOnly = (locked(usePreview(), "sets") || Boolean(startId)) && tool === "sets";
  const startQuestion = tool === "sets" && pool.find((q) => q.id === startId);
  const [round, setRound] = useState<Round | null>(
    startQuestion ? { tool, questions: [startQuestion], seconds: 0 } : null,
  );
  const [review, setReview] = useState<Review | null>(null);
  const isRush = tool === "rush";
  const [rushSubject, setRushSubject] = useState<Item["subject"] | null>(null);
  const [minutes, setMinutes] = useState(defaultRush.seconds / 60);
  const [difficulty, setDifficulty] = useState(defaultRush.level);
  const rush = isRush ? rushOptions(pool, scores, minutes * 60, difficulty) : null;
  function finish(next: Review | null) {
    setRound(null);
    if (next) setReview(next);
    if (next && next.tool === tool && next.answers.length && (isRush || tool === "adaptive")) {
      setScores((current) => [next.score, ...current].slice(0, 100));
    }
  }
  function launch(subject: Item["subject"]) {
    if (isRush) {
      setRushSubject(subject);
      return;
    }
    const candidates = interleave(shuffle(pool.filter((q) => q.subject === subject)));
    // Include a range of skills before adapting the next module.
    const questions = [
      ...candidates.filter((q) => q.difficulty === "Easy").slice(0, 1),
      ...candidates.filter((q) => q.difficulty === "Medium").slice(0, 4),
      ...candidates.filter((q) => q.difficulty === "Hard").slice(0, 1),
    ];
    if (questions.length) setRound({ tool, questions, seconds: 0 });
  }
  return (
    <div className={p.workspace}>
      {tool === "sets" && startId && !startQuestion && (
        <p role="status" className={s.muted}>
          That question is unavailable.
        </p>
      )}
      {isRush || tool === "adaptive" ? (
        <>
          <RoundIntro tool={tool} />
          {isRush && (
            <div className={p.rushSettings}>
              <div
                className={s.switcher + " " + p.duration}
                role="group"
                aria-label="Time limit"
                data-slide-track=""
              >
                {[2, 5, 10].map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={minutes === option}
                    onClick={() => setMinutes(option)}
                  >
                    {option} min
                  </button>
                ))}
              </div>
              <Selector
                label="Difficulty"
                value={difficulty}
                values={["All levels", "Easy", "Medium", "Hard"]}
                icon={Signal}
                onSelect={setDifficulty}
              />
            </div>
          )}
          <SubjectCards rushPool={rush?.questions} scores={rush?.scores ?? scores} launch={launch} />
          {rush && rushSubject && (
            <RushSetup
              subject={rushSubject}
              questions={rush.questions.filter((q) => q.subject === rushSubject)}
              events={events}
              seconds={minutes * 60}
              level={difficulty}
              close={() => setRushSubject(null)}
              start={(questions) => {
                setRushSubject(null);
                setRound({ tool, questions, seconds: minutes * 60, level: difficulty });
              }}
            />
          )}
          <Guide tool={tool} />
          {scores.length > 0 && (
            <section className={p.frame}>
              <div className={p.bar}>
                <h3 className={s.row}>
                  <Trophy size={19} /> Recent rounds
                </h3>
              </div>
              {scores.slice(0, 5).map((score) => (
                <div className={p.result} key={score.at}>
                  <span className={p.tile} data-subject={score.subject}>
                    {score.subject === "Math" ? <ChartSpline size={19} /> : <BookOpen size={19} />}
                  </span>
                  <strong>
                    {score.subject}
                    {isRush && (
                      <span className={p.historyPace}>
                        {" "}
                        · {(score.seconds ?? defaultRush.seconds) / 60} min
                        {score.level && score.level !== "All levels" && " · " + score.level}
                      </span>
                    )}
                  </strong>
                  <span className={s.muted}>
                    {new Date(score.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </span>
                  {isRush && (
                    <span className={p.run}>
                      <Flame size={16} className={p.flame} />
                      {score.best} in a row
                      {score.stars != null && (
                        <>
                          <Star size={15} aria-label="Stars" className={p.flame} />
                          {score.stars}
                        </>
                      )}
                    </span>
                  )}
                  <strong>
                    {score.right} / {score.total} correct
                  </strong>
                </div>
              ))}
            </section>
          )}
        </>
      ) : (
        reviewOnly ? <div className={s.row}>
          <Link prefetch={false} className={s.pill} href="/study/mistakes">Back to mistakes</Link>
          <Link prefetch={false} className={s.pill} href="/study/sets">Custom practice</Link>
        </div> : <Builder pool={pool} events={events} tool={tool} play={setRound} />
      )}
      {round && <Session scope={scope} round={round} pool={pool} record={record} finish={finish} />}
      {review && !round && (
        <ReviewDialog review={review} pool={pool} onClose={() => setReview(null)} play={setRound} />
      )}
    </div>
  );
}

function TopicList({
  questions,
  latest,
  onBrowse,
}: {
  questions: Item[];
  latest: Map<string, boolean>;
  onBrowse: (skill: string) => void;
}) {
  return (
    <div className={p.topicGrid}>
      {subjects.map((subject) => {
        const groups = new Map<string, Item[]>();
        for (const q of questions) {
          if (q.subject !== subject) continue;
          const rows = groups.get(q.skill);
          if (rows) rows.push(q);
          else groups.set(q.skill, [q]);
        }
        if (!groups.size) return null;
        const Icon = subject === "English" ? BookOpen : ChartSpline;
        return (
          <section key={subject} data-subject={subject} className={p.topicGroup}>
            <div className={p.topicHeading}>
              <Icon size={20} />
              <h3>{subject}</h3>
              <span>Attempted</span>
            </div>
            {Array.from(groups, ([skill, rows]) => {
              const attempted = rows.filter((q) => latest.has(q.id)).length;
              return (
                <button key={skill} onClick={() => onBrowse(skill)} className={p.topicRow}>
                  <SkillMark q={rows[0]} />
                  <strong>{skill}</strong>
                  <span className={p.progressTrack} aria-hidden>
                    <span style={{ width: (100 * attempted) / rows.length + "%" }} />
                  </span>
                  <span className={p.fraction}>
                    {attempted} / {rows.length}
                  </span>
                  <ChevronRight size={17} />
                </button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

function Builder({
  pool,
  events,
  tool,
  play,
}: {
  pool: Item[];
  events: Result[];
  tool: "sets" | "challenge";
  play: (round: Round) => void;
}) {
  const challenge = tool === "challenge";
  const [browsing, setBrowsing] = useState(false);
  const [byTopic, setByTopic] = useState(false);
  const catalog = useRef<HTMLElement>(null);
  const [subject, setSubject] = useState("Both subjects");
  const [skill, setSkill] = useState("All skills");
  const [level, setLevel] = useState(challenge ? "Hard" : "All levels");
  const [status, setStatus] = useState("Any result");
  const [length, setLength] = useState("5 questions");
  const [timer, setTimer] = useState("Untimed");
  const latest = new Map(events.map((event) => [event.id, event.correct]));
  function result(q: Item) {
    return !latest.has(q.id) ? "Unseen" : latest.get(q.id) ? "Correct" : "Missed";
  }
  const candidates = pool.filter(
    (q) => (subject === "Both subjects" || subject === q.subject) && (!challenge || q.difficulty === "Hard"),
  );
  const skills = Array.from(new Set(candidates.map((q) => q.skill))).sort();
  const questions = candidates.filter(
    (q) =>
      (skill === "All skills" || skill === q.skill) &&
      (level === "All levels" || q.difficulty === level) &&
      (status === "Any result" || result(q) === status),
  );
  const count = Math.min(parseInt(length) || questions.length, questions.length);
  function reset() {
    setSubject("Both subjects");
    setSkill("All skills");
    setLevel(challenge ? "Hard" : "All levels");
    setStatus("Any result");
  }

  if (challenge && !browsing) {
    return (
      <>
        <RoundIntro tool="challenge" />
        <SubjectCards
          challenge={pool.filter((q) => q.difficulty === "Hard")}
          launch={(next) => {
            reset();
            setSubject(next);
            setBrowsing(true);
          }}
        />
        <Guide tool="challenge" />
      </>
    );
  }
  return (
    <>
      {!challenge && (
        <StudyIntro pose="sets" title="Build your own practice set">
          Choose a subject and skill, then set the number of questions and the time limit.
        </StudyIntro>
      )}
      {challenge && (
        <div className={s.spread}>
          <button className={s.pill} onClick={() => setBrowsing(false)}>
            <ArrowLeft size={15} />
            Subjects
          </button>
          <span className={p.run}>
            <Level difficulty="Hard" /> only
          </span>
        </div>
      )}
      <section className={p.setup} aria-label="Practice settings">
        <div className={p.filters}>
          <Selector
            label="Subject"
            value={subject}
            values={["Both subjects", ...subjects]}
            icon={BookOpen}
            onSelect={(value) => {
              setSubject(value);
              setSkill("All skills");
            }}
          />
          <Selector
            label="Skill"
            value={skill}
            values={["All skills", ...skills]}
            icon={Target}
            onSelect={setSkill}
          />
          {!challenge && (
            <Selector
              label="Difficulty"
              value={level}
              values={["All levels", "Easy", "Medium", "Hard"]}
              icon={Signal}
              onSelect={setLevel}
            />
          )}
          <Selector
            label="Last result"
            value={status}
            values={["Any result", "Unseen", "Missed", "Correct"]}
            icon={ListChecks}
            onSelect={setStatus}
          />

          <button className={s.pill + " " + p.reset} onClick={reset}>
            <RotateCcw size={14} />
            Reset filters
          </button>
        </div>
        <div className={p.build}>
          <div className={p.buildTitle}>
            <div className={p.tile}>
              <ListChecks size={21} aria-hidden />
            </div>
            <div>
              <h3>
                {skill !== "All skills"
                  ? "Practice " + skill.toLowerCase()
                  : challenge
                    ? "Practice hard questions"
                    : "Practice all topics"}
              </h3>
              <p aria-live="polite">
                {count
                  ? questionCount(questions.length) + " available. Choose your set size and time limit."
                  : "No questions match these filters."}
              </p>
            </div>
          </div>
          <div className={p.settings}>
            <Selector
              label="Set size"
              value={length}
              values={["5 questions", "10 questions", "20 questions", "All matches"]}
              icon={Layers}
              onSelect={setLength}
            />
            <Selector
              label="Time limit"
              value={timer}
              values={["Untimed", "5 minutes", "10 minutes", "20 minutes", "35 minutes"]}
              icon={Clock3}
              onSelect={setTimer}
            />

            <button
              disabled={!count}
              className={s.action + " " + p.launch}
              onClick={() =>
                play({
                  tool,
                  questions: interleave(shuffle(questions)).slice(0, count),
                  seconds: (parseInt(timer) || 0) * 60,
                })
              }
            >
              Start {questionCount(count)}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <section className={p.catalog} ref={catalog}>
        <div className={p.bar}>
          <h3>
            Questions <span className={p.count}>{questions.length}</span>
          </h3>
          <div
            className={s.switcher + " " + p.byView}
            role="group"
            aria-label="Browse questions"
            data-slide-track=""
          >
            <button aria-pressed={!byTopic} onClick={() => setByTopic(false)}>
              <ListChecks size={16} />
              By question
            </button>
            <button
              aria-pressed={byTopic}
              onClick={() => {
                setByTopic(true);
                setSkill("All skills");
              }}
            >
              <Layers size={16} />
              By skill
            </button>
          </div>
        </div>
        {questions.length === 0 ? (
          <div className={p.empty}>
            <Search size={22} />
            <strong>No questions found</strong>
            <button className={s.button} onClick={reset}>
              Show all questions
            </button>
          </div>
        ) : byTopic ? (
          <TopicList
            questions={questions}
            latest={latest}
            onBrowse={(name) => {
              setSkill(name);
              setByTopic(false);
              requestAnimationFrame(() => {
                catalog.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
                catalog.current?.closest("main")?.scrollTo({ top: 0 });
              });
            }}
          />
        ) : (
          <div className={p.list}>
            {questions.map((q) => {
              const state = result(q);
              return (
                <button
                  key={q.id}
                  className={p.item}
                  onClick={() => play({ tool, questions: [q], seconds: 0 })}
                >
                  <SkillMark q={q} />
                  <span className={p.lead}>
                    <span className={p.skillRow}>
                      <strong>{q.skill}</strong>
                      <span>{q.subject}</span>
                    </span>
                    <span className={p.preview}>{text(q, q.passage || q.prompt)}</span>
                  </span>
                  <span className={p.itemMeta}>
                    <Level difficulty={q.difficulty} />
                    <span className={p.status} data-state={state}>
                      {state === "Unseen" ? (
                        <Circle size={14} />
                      ) : state === "Correct" ? (
                        <CircleCheck size={16} />
                      ) : (
                        <CircleX size={16} />
                      )}
                      {state}
                    </span>
                  </span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function useDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    const nested = dialog.parentElement?.closest("dialog");
    if (!nested) html.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      if (!nested) html.style.overflow = overflow;
    };
  }, []);
  return ref;
}

type SessionProps = Pick<Props, "scope" | "pool" | "record"> & {
  round: Round;
  finalTitle?: string;
  remix?: boolean;
  finish: (review: Review | null) => void;
};

type Draft = { answer?: string; strikes?: number[]; marks?: string[]; note?: string; marked?: boolean };
type PracticePopup = "exit" | "reference" | "notes" | "directions" | "hint" | "solution" | "tutor";

export function Session({ scope, round, pool, record, finish, remix, finalTitle }: SessionProps) {
  const { tool } = round;
  const rush = tool === "rush",
    adaptive = tool === "adaptive";
  const scored = adaptive || Boolean(finalTitle);
  const allowHelp = !rush && !scored;
  const pace = round.seconds / round.questions.length;
  const dialog = useDialog();
  const heading = useRef<HTMLHeadingElement>(null);
  const [questions, setQuestions] = useState(round.questions);
  const [answers, setAnswers] = useState<Result[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [notice, setNotice] = useState("");
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(round.seconds);
  const remixStart = useRef<number | null>(null);
  const [calc, setCalc] = useState(false);
  const [dock, setDock] = useState<CalculatorDock>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [popup, setPopup] = useState<PracticePopup | null>(null);
  const [crossOut, setCrossOut] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const navId = useId();
  const deadline = useRef(0),
    start = useRef(0),
    closed = useRef(false);
  const spent = useRef<Record<string, number>>({});
  function onRemix(active: boolean) {
    if (active) {
      remixStart.current = Date.now();
      return;
    }
    if (remixStart.current === null) return;
    const duration = Date.now() - remixStart.current;
    start.current = start.current + duration;
    if (deadline.current) deadline.current = deadline.current + duration;
    remixStart.current = null;
  }

  const q = questions[index];
  const attempts = new Map(answers.map((answer) => [answer.id, answer]));
  const checked = attempts.get(q.id);
  const earned = rush && checked ? rushStars(checked, pace) : 0;
  const draft = drafts[q.id] ?? {};
  const given = draft.answer ?? "",
    strikes = draft.strikes ?? [];
  const total = adaptive ? 12 : questions.length;
  const streak = streaks(answers);
  // Only unsubmitted questions count toward the next adaptive module. A visit to
  // an already submitted answer cannot advance the branch or record another result.
  const pending = questions
    .map((item, i) => (!attempts.has(item.id) ? i : -1))
    .filter((i) => i >= 0);
  const last = answers.length + Number(!checked) === total;
  const moduleEnd = adaptive && questions.length === 6 && pending.length === 1 && !checked;
  const title = finalTitle ?? (remix ? "Remix" : tools[tool][0]);
  const math = q.subject === "Math";
  const update = (patch: Draft) =>
    setDrafts((current) => ({ ...current, [q.id]: { ...current[q.id], ...patch } }));

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  function complete(results: Result[], expired = false) {
    if (closed.current) return;
    closed.current = true;
    const subject = questions.every((item) => item.subject === q.subject) ? q.subject : "Mixed";
    const { right, best } = streaks(results);
    const score = {
      subject,
      right,
      best,
      ...(rush && { stars: results.reduce((n, answer) => n + rushStars(answer, pace), 0) }),
      seconds: round.seconds,
      level: round.level,
      total: results.length,
      at: new Date().toISOString(),
    };
    const byId = new Map(results.map((row) => [row.id, row]));
    const ordered = questions.flatMap((item, i) => {
      const row = byId.get(item.id);
      return row ? [{ ...row, number: i + 1, marked: drafts[item.id]?.marked }] : [];
    });
    finish({ answers: ordered, score, expired, tool });
  }
  const expire = useEffectEvent(() => complete(answers, true));
  useEffect(() => {
    start.current = Date.now();
    if (!round.seconds) return;
    deadline.current = start.current + round.seconds * 1000;
    const timer = window.setInterval(() => {
      if (remixStart.current !== null) return;
      const seconds = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) expire();
    }, 250);
    return () => window.clearInterval(timer);
  }, [round.seconds]);

  function leave() {
    if (remix) return finish(null);
    if (answers.length === total) complete(answers);
    else setPopup("exit");
  }

  function jump(next: number) {
    setNavOpen(false);
    if (next === index) return;
    const now = Date.now();
    spent.current[q.id] = (spent.current[q.id] ?? 0) + now - start.current;
    start.current = now;
    setCalc(false);
    setIndex(next);
    setNotice("");
  }

  function advance(results: Result[]) {
    if (results.length === total) {
      complete(results);
      return;
    }
    if (moduleEnd) {
      const subjectPool = pool.filter((item) => item.subject === q.subject);
      setQuestions([
        ...questions,
        ...interleave(secondModule(subjectPool, questions, streaks(results).right)),
      ]);
      jump(6);
    } else {
      jump(pending.find((i) => i > index) ?? pending[0]);
    }
  }

  function submit() {
    if (closed.current) return;
    if (deadline.current && Date.now() >= deadline.current) {
      complete(answers, true);
      return;
    }
    if (checked) {
      advance(answers);
      return;
    }
    if (!given.trim()) return;
    if (!q.choices && parseBankNumber(given) === null) {
      setNotice("Enter a number or a fraction, such as 3/2.");
      return;
    }
    const result = {
      id: q.id,
      given: given.trim(),
      correct: gradeBankAnswer(q, given),
      at: new Date().toISOString(),
      seconds: Math.max(1, Math.round(((spent.current[q.id] ?? 0) + Date.now() - start.current) / 1000)),
      mode: title,
    };
    const results = [...answers, result];
    setAnswers(results);
    record(result);
    if (scored) advance(results);
  }

  const notes = (
    <button type="button" className={b.quietButton} aria-label="Notes" onClick={() => setPopup("notes")}>
      <NotesIcon size={18} />
      <span>Notes</span>
    </button>
  );
  function toggleHighlight() {
    window.getSelection()?.removeAllRanges();
    setHighlight((value) => !value);
  }
  const marks = draft.marks ?? [];
  const result = !scored && checked ? (checked.correct ? "correct" : "incorrect") : undefined;
  const prompt = q.id.startsWith("variant-") ? q.prompt.replace(/\$(\d+)/g, "$1 dollars") : q.prompt;
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={b.practice}
      data-calculator-dock={calc ? dock : undefined}
      style={
        width === null ? undefined : ({ "--bank-calculator-preferred-width": width + "px" } as CSSProperties)
      }
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (navOpen) setNavOpen(false);
        else if (calc) setCalc(false);
        else leave();
      }}
    >
      <CalculatorVerificationProvider>
        <form
          className={b.practiceMain}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            submit();
          }}
        >
          <QuestionToolbar
            title={adaptive ? title + " · Module " + (index < 6 ? 1 : 2) : title}
            directions={() => setPopup("directions")}
            exit={
              <button
                type="button"
                className={b.exitButton}
                onClick={leave}
                aria-label={remix ? "Back to original" : "Exit practice"}
              >
                <ArrowLeft size={18} />
                <span>{remix ? "Back" : "Exit"}</span>
              </button>
            }
            timer={
              round.seconds ? (
                <strong className={remaining > 0 && remaining <= 30 ? p.warning : undefined}>
                  <Clock3 size={16} />
                  {clock(remaining)}
                </strong>
              ) : (
                <PracticeTimer />
              )
            }
            tools={
              math ? (
                <BankStudyToolbar
                  highlightMode={highlight}
                  onHighlight={toggleHighlight}
                  onReference={() => setPopup("reference")}
                  onNotes={() => setPopup("notes")}
                  calculator={
                    <button
                      type="button"
                      className={b.quietButton}
                      aria-label="Calculator"
                      aria-pressed={calc}
                      onClick={() => setCalc(!calc)}
                    >
                      <Calculator size={17} />
                      <span>Calculator</span>
                    </button>
                  }
                />
              ) : (
                <div className={b.tools}>
                  {notes}
                  <button
                    type="button"
                    className={b.quietButton}
                    aria-label="Highlight passage"
                    aria-pressed={highlight}
                    onClick={toggleHighlight}
                  >
                    <HighlightIcon size={18} />
                    <span>Highlight</span>
                  </button>
                </div>
              )
            }
            progress={rush ? remaining / round.seconds : answers.length / total}
          />
          <div className={b.practiceBody} key={q.id}>
            <h2 ref={heading} className={b.srOnly} tabIndex={-1}>
              Question {index + 1} of {total}
            </h2>
            <QuestionCard
              number={index + 1}
              skill={q.skill}
              difficulty={q.difficulty}
              review={{ marked: !!draft.marked, toggle: () => update({ marked: !draft.marked }) }}
              crossOut={crossOut}
              onCrossOut={q.choices && !checked ? () => setCrossOut((v) => !v) : undefined}
              flash={result === "correct"}
              passage={
                q.passage && (
                  <>
                    <HighlightablePrompt
                      prompt={q.passage}
                      marks={marks}
                      highlighting={highlight}
                      onChange={(marks) => update({ marks })}
                    />
                    {q.table && <PassageTable table={q.table} />}
                  </>
                )
              }
            >
              {q.passage ? (
                <p className={b.prompt}>{q.prompt}</p>
              ) : (
                <HighlightablePrompt
                  prompt={prompt}
                  marks={marks}
                  highlighting={highlight}
                  onChange={(marks) => update({ marks })}
                />
              )}
              {q.choices ? (
                <QuestionChoices
                  math={math}
                  choices={q.choices}
                  selected={q.choices.indexOf(given)}
                  onPick={(i) => update({ answer: q.choices![i] })}
                  disabled={!!checked}
                  hidden={checked ? [] : strikes}
                  onStrike={
                    crossOut && !checked
                      ? (i) =>
                          update({
                            answer: q.choices![i] === given ? "" : given,
                            strikes: strikes.includes(i) ? strikes.filter((n) => n !== i) : [...strikes, i],
                          })
                      : undefined
                  }
                  stateOf={(choice) =>
                    result
                      ? choice === q.answer
                        ? "correct"
                        : choice === given
                          ? "incorrect"
                          : undefined
                      : undefined
                  }
                />
              ) : (
                <NumericEntry
                  id={navId + "-answer"}
                  value={given}
                  readOnly={!!checked}
                  maxLength={60}
                  result={result}
                  onChange={(answer) => {
                    update({ answer });
                    setNotice("");
                  }}
                />
              )}
              {notice && (
                <p className={b.feedback} role="alert">
                  {notice}
                </p>
              )}
              {checked &&
                !rush &&
                (allowHelp ? (
                  <div className={p.feedback} data-correct={checked.correct} role="status">
                    <div className={p.status} data-state={checked.correct ? "Correct" : "Missed"}>
                      {checked.correct ? (
                        <>
                          <CircleCheck size={18} />
                          Correct
                        </>
                      ) : (
                        <>
                          <CircleX size={18} />
                          Incorrect
                        </>
                      )}
                    </div>
                    <Explanation q={q} />
                  </div>
                ) : (
                  <p className={b.feedback} role="status">
                    Answer submitted. Review your results after {finalTitle ? "the test" : "both modules"}.
                  </p>
                ))}
            </QuestionCard>
          </div>
          <QuestionFooter>
            <div className={b.footerNavigation}>
              <button
                type="button"
                className={b.stepButton}
                disabled={!index}
                aria-label="Previous question"
                onClick={() => jump(index - 1)}
              >
                <ArrowLeft size={17} />
                <span>Previous</span>
              </button>
              <button
                type="button"
                className={b.navigatorButton}
                ref={navTrigger}
                aria-expanded={navOpen}
                aria-controls={navOpen ? navId : undefined}
                onClick={() => setNavOpen(!navOpen)}
              >
                <span>
                  <span className={b.navLabel}>Question </span>
                  {index + 1} of {total}
                </span>
                <ChevronUp size={16} className={b.navChevron} />
              </button>
            </div>
            {rush && (
              <div className={p.rushScore} role="status" aria-atomic="true">
                {checked ? (
                  checked.correct ? (
                    <>
                      <span className={p.status} data-state="Correct">
                        <CircleCheck size={18} />
                        Correct
                      </span>
                      <span className={p.earned} role="img" aria-label={earned + " of 3 stars"}>
                        {[1, 2, 3].map((n) => (
                          <Star key={n} size={18} fill={n <= earned ? "currentColor" : "none"} />
                        ))}
                      </span>
                      <span className={p.run}>
                        <Flame size={16} className={p.flame} />
                        {streak.current} in a row
                      </span>
                    </>
                  ) : (
                    <>
                      <span className={p.status} data-state="Missed">
                        <CircleX size={18} />
                        Incorrect
                      </span>
                      <span>
                        Correct answer ·{" "}
                        {q.choices
                          ? String.fromCharCode(65 + q.choices.indexOf(q.answer))
                          : text(q, q.answer)}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    <span className={p.run}>
                      <Flame size={18} className={p.flame} />
                      {streak.current} in a row
                    </span>
                    <span>{streak.right} correct</span>
                    <span className={p.run}>
                      <Star size={15} className={p.flame} />
                      {Math.floor(pace)}s target
                    </span>
                  </>
                )}
              </div>
            )}
            {allowHelp && (
              <div className={b.helpers} data-question-help aria-label="Question help">
                <button
                  type="button"
                  className={b.quietButton}
                  data-help="hint"
                  onClick={() => setPopup("hint")}
                >
                  <HintIcon size={19} />
                  Hint
                </button>
                <button
                  type="button"
                  className={b.quietButton}
                  data-help="tutor"
                  onClick={() => setPopup("tutor")}
                >
                  <SolvePlotTutorIcon size={19} />
                  Ask AI
                </button>
                {!remix && <RemixButton item={q} className={b.quietButton} onOpenChange={onRemix} />}
                <button
                  type="button"
                  className={b.quietButton}
                  data-help="solution"
                  onClick={() => setPopup("solution")}
                >
                  <SolutionIcon size={19} />
                  Solution
                </button>
              </div>
            )}
            <div className={b.footerActions}>
              <button
                type="submit"
                className={b.nextButton}
                data-rush={rush || undefined}
                disabled={!given.trim()}
              >
                {checked || scored
                  ? last
                    ? "Finish"
                    : moduleEnd
                      ? "Start module 2"
                      : "Next"
                  : "Check answer"}
                <ArrowRight size={16} />
              </button>
            </div>
            {navOpen && (
              <QuestionNavigator
                id={navId}
                title={adaptive && questions.length === 6 ? "Questions in module 1" : "Questions in this set"}
                triggerRef={navTrigger}
                graded={!scored}
                onPick={jump}
                onClose={(restore) => {
                  setNavOpen(false);
                  if (restore) navTrigger.current?.focus();
                }}
                items={questions.map((item, i) => {
                  const saved = drafts[item.id];
                  const done = attempts.get(item.id);
                  const status =
                    done && !scored
                      ? done.correct
                        ? "correct"
                        : "incorrect"
                      : done || saved?.answer?.trim()
                        ? "answered"
                        : "new";
                  return {
                    id: item.id,
                    current: i === index,
                    marked: saved?.marked,
                    status,
                    label: [
                      "Question " + (i + 1),
                      i === index && "current",
                      status === "new" ? "unanswered" : status,
                      saved?.marked && "marked for review",
                    ]
                      .filter(Boolean)
                      .join(", "),
                  };
                })}
              />
            )}
          </QuestionFooter>
        </form>
        {math && (
          <BankCalculatorPanel
            open={calc}
            onClose={() => setCalc(false)}
            dock={dock}
            onDockChange={setDock}
            onDockWidthChange={setWidth}
          >
            <DesmosCalculator
              loadingFallback={<BankCalculatorSkeleton />}
              expressions={EMPTY_ROWS}
              bounds={null}
              revision={0}
              initialExpressionsOpen
              openExpressionsOnLoad
              bare
              stateKey={"practice:" + scope + ":" + q.id}
            />
          </BankCalculatorPanel>
        )}
        {popup && (
          <Popup
            page={popup}
            attempted={answers.length}
            q={q}
            onNote={(note) => update({ note })}
            note={draft.note ?? ""}
            given={given}
            correct={checked?.correct}
            mode={finalTitle ? "final" : tool}
            dismiss={() => setPopup(null)}
            end={() => (answers.length ? complete(answers) : finish(null))}
          />
        )}
      </CalculatorVerificationProvider>
    </dialog>
  );
}

function Popup({
  page,
  attempted,
  mode,
  note,
  onNote,
  q,
  given,
  correct,
  dismiss,
  end,
}: {
  page: PracticePopup;
  attempted: number;
  mode: Tool | "final";
  note: string;
  onNote: (note: string) => void;
  q: Item;
  given: string;
  correct?: boolean;
  dismiss: () => void;
  end: () => void;
}) {
  const dialog = useDialog();
  const title = {
    reference: "SAT Math reference",
    exit: "End this session?",
    notes: "Notes",
    directions: "Directions",
    hint: "Hint",
    solution: "Solution",
    tutor: "Ask AI",
  }[page];
  const task =
    mode === "final"
      ? "Next submits your answer. Use the question list to skip a question or revisit your work. Submitted answers are final. Finish the entire test to save your score and review solutions."
      : mode === "rush"
      ? "Choose Check answer to lock in your answer and see your stars. Select Next when you’re ready. The clock keeps running. Use the question list to skip a question or return to it. Solutions unlock after the round."
      : mode === "adaptive"
        ? "Submit six answers in each module. Once submitted, your answer is final. You can mark a question or jump back to see your work. Solutions appear after the test."
        : "Choose an answer or enter a number, then select Check answer. Your first checked answer is recorded. Use the question list to revisit answers, drafts and marked questions.";
  return (
    <dialog aria-label={title} className={b.modal} ref={dialog} onCancel={dismiss}>
      <header>
        <h2>{title}</h2>
        <button type="button" className={b.iconButton} aria-label="Close" onClick={dismiss}>
          <X size={17} />
        </button>
      </header>
      {page === "reference" && <MathReference />}
      {page === "directions" && <p>{task}</p>}
      {page === "notes" && <QuestionNotes value={note} onChange={onNote} onDone={dismiss} />}
      {page === "hint" && <p>{text(q, hintFor(q))}</p>}
      {page === "solution" && <Explanation q={q} />}
      {page === "tutor" && (
        <div className={s.stack}>
          <p>{text(q, q.prompt)}</p>
          <AskCoach
            label={correct === false ? "Explain my mistake" : "Show me how to solve this"}
            question={tutorDraft(q, correct === false ? "mistake" : "method", given)}
          />
        </div>
      )}
      {page === "exit" && (
        <div className={s.stack}>
          <p>
            {attempted
              ? mode === "final" ? "You can review submitted answers now. Only a complete test counts toward your best score." : "You can review your submitted answers now."
              : "You haven’t submitted an answer yet."}
          </p>
          <div className={s.row}>
            <button type="button" className={s.button} onClick={dismiss}>
              Keep practicing
            </button>
            <button type="button" className={s.action} onClick={end}>
              {attempted ? "End and review" : "Exit practice"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

function hintFor(q: Item) {
  if (q.hint) return q.hint;
  if (q.subject === "English") {
    if (/transition/i.test(q.skill))
      return "Read the sentences on either side of the blank. Does the second one build on the first, give a result, or introduce a contrast?";
    if (/words in context/i.test(q.skill))
      return "Cover the choices. Supply an ordinary word that fits the sentence, then match it to the closest choice.";
    if (/boundaries|form, structure/i.test(q.skill))
      return "Find the subject and main verb. Decide whether the words on either side of the blank form complete sentences.";
    if (q.table)
      return "Match the claim to a specific row and column. Check both the units and the direction of the comparison.";
    return "Put the main claim in your own words. Cross out any choice that adds a detail the text never establishes.";
  }
  if (/percent/i.test(q.skill))
    return "Write each percent change as a multiplier. Apply that multiplier to the amount just before the change.";
  if (/system/i.test(q.skill))
    return "Isolate one variable and substitute it into the other equation. Check which quantity the question asks for.";
  if (/quadratic|nonlinear/i.test(q.skill))
    return "Sketch the graph. A turning point gives an extreme value, and an intersection gives a shared solution.";
  if (/circle/i.test(q.skill))
    return "Start by identifying the radius. For an arc or sector, use the central angle as a fraction of 360 degrees.";
  if (/probability/i.test(q.skill))
    return "Choose the group that satisfies any condition first. Count the favorable outcomes in that group.";
  if (/trigonometry|triangle/i.test(q.skill))
    return "Label the angles and known sides on a sketch. Look for equal angles, a right angle or a useful ratio.";
  if (/data|sample/i.test(q.skill))
    return "Identify the quantity being compared. Check whether the change affects the center, the spread or both.";
  if (/area|volume|rate|ratio/i.test(q.skill))
    return "Convert all lengths and rates to compatible units before combining them. Check the units of the result.";
  if (/equivalent/i.test(q.skill))
    return "Expand and collect like terms. Compare the coefficient of each power of the variable.";
  return "Name the unknown and write an equation using the quantities you know. Check a possible solution in the original relationship.";
}
function Explanation({ q }: { q: Item }) {
  return (
    <div className={p.explanation}>
      <div className={p.solution}>
        <span>
          <Check size={16} />
          Correct answer
        </span>
        <strong>{text(q, q.answer)}</strong>
      </div>
      <div className={p.reason}>
        <strong>Why it works</strong>
        <p>{text(q, q.why)}</p>
      </div>
      {q.method && (
        <details>
          <summary className={s.row}>
            Another approach
            <ChevronDown size={15} />
          </summary>
          <p>{text(q, q.method)}</p>
        </details>
      )}
    </div>
  );
}

function ReviewDialog({
  review,
  pool,
  onClose,
  play,
}: {
  review: Review;
  pool: Item[];
  onClose: () => void;
  play: (round: Round) => void;
}) {
  const dialog = useDialog();
  const { score, answers, tool } = review;
  const skills = summarize(pool, answers);
  // Only send skill names to Tutor. Keep scores and student answers in the local review.
  const focus = skills.filter((skill) => skill.right < skill.total);
  const report = (focus.length ? focus : skills)
    .slice(0, 4)
    .map((skill) => skill.name)
    .join(", ");
  const questions = answers.map((answer) => pool.find((q) => q.id === answer.id)!);
  const missed = questions.filter((_, i) => !answers[i].correct);
  const first = streaks(answers.slice(0, 6)).right;
  const title = review.expired ? "Time’s up" : "Practice review";
  return (
    <dialog ref={dialog} className={b.modal + " " + p.review} aria-label={title} onCancel={onClose}>
      <header>
        <div className={p.reviewTitle}>
          <StudyBuddy pose={score.right > 0 ? "celebrate" : "tip"} className={p.builderBuddy} />
          <div>
            <h2>{title}</h2>
            <span className={s.muted}>
              {tools[tool][0]} · {score.subject}
              {tool === "rush" &&
                " · " +
                  (score.seconds ?? defaultRush.seconds) / 60 +
                  " min · " +
                  (score.level ?? defaultRush.level)}
            </span>
          </div>
        </div>
        <button className={b.iconButton} aria-label="Close review" onClick={onClose}>
          <X size={18} />
        </button>
      </header>
      {score.total === 0 ? (
        <div className={p.empty}>
          <Clock3 size={22} />
          <strong>No answers submitted</strong>
          <p>Try another round when you’re ready.</p>
        </div>
      ) : (
        <div className={s.stack}>
          <div className={p.summary}>
            <div className={p.statistics}>
              <div>
                <span>
                  <CircleCheck size={16} />
                  Correct
                </span>
                <strong>
                  {score.right} / {score.total}
                </strong>
              </div>
              <div>
                <span>
                  <Target size={16} />
                  Accuracy
                </span>
                <strong>{Math.round((score.right * 100) / score.total)}%</strong>
              </div>
              <div>
                <span>
                  <Flame size={16} className={p.flame} />
                  Best streak
                </span>
                <strong>{score.best}</strong>
              </div>
            </div>
            {tool === "rush" && (
              <div className={p.modules}>
                <strong>
                  <Star size={16} className={p.flame} fill="currentColor" /> {score.stars} of{" "}
                  {score.total * 3} stars
                </strong>
                {focus.length > 0 && <p>Practice next · {focus[0].name}</p>}
              </div>
            )}
            {tool === "adaptive" && score.total > 6 && (
              <div className={p.modules}>
                <strong>Module 1 · {first}/6</strong>
                <strong>
                  Module 2 · {score.right - first}/{score.total - 6}
                </strong>
                <p>
                  {first >= 4
                    ? "You qualified for a harder second module."
                    : "Your second module focused on foundational skills."}
                </p>
              </div>
            )}
          </div>
          <div className={s.row}>
            {missed.length > 0 && (
              <button
                className={s.action}
                onClick={() => play({ questions: missed, tool: "sets", seconds: 0 })}
              >
                <RotateCcw size={15} />
                Retry missed ({missed.length})
              </button>
            )}
            <Link prefetch={false}
              className={s.button}
              href={tutor(
                "Help me review these SAT skills in priority order. Suggest a targeted follow-up drill for each. " +
                  report,
              )}
            >
              <Sparkles size={15} />
              AI review
            </Link>
            <Link prefetch={false} className={s.button} href="/study/analysis">
              Practice analysis
              <ArrowRight size={15} />
            </Link>
          </div>
          <section className={p.breakdown}>
            <div className={p.bar}>
              <h3>Review answers</h3>
              <span className={s.muted}>{questionCount(answers.length)}</span>
            </div>
            {questions.map((q, i) => {
              const answer = answers[i];
              return (
                <details key={q.id} data-correct={answer.correct}>
                  <summary>
                    <span className={p.order}>
                      {answer.correct ? <CircleCheck size={17} /> : <CircleX size={17} />}
                      <span className={b.srOnly}>{answer.correct ? "Correct" : "Missed"}</span>
                      {answer.number}
                    </span>
                    <span className={p.questionLabel}>
                      {answer.marked && (
                        <Bookmark size={15} aria-label="Marked for review" fill="currentColor" />
                      )}
                      <SkillMark q={q} />
                      <strong>{q.skill}</strong>
                    </span>
                    <span className={s.muted}>{clock(answer.seconds || 0)}</span>
                    <ChevronDown size={16} />
                  </summary>
                  <div className={p.detail}>
                    <ReviewQuestion item={q} number={answer.number} given={answer.given} />
                    {!answer.correct && (
                      <div className={p.solution} data-incorrect>
                        <span>
                          <X size={16} />
                          Your answer
                        </span>
                        <strong>{text(q, answer.given || "")}</strong>
                      </div>
                    )}
                    <Explanation q={q} />
                    <div className={s.row}>
                      <RemixButton item={q} />
                      <AskCoach
                        label={answer.correct ? "Ask AI" : "Explain my mistake"}
                        question={tutorDraft(q, answer.correct ? "method" : "mistake", answer.given)}
                      />
                    </div>
                  </div>
                </details>
              );
            })}
          </section>
        </div>
      )}
      <button className={b.primary} onClick={onClose}>
        Done
      </button>
    </dialog>
  );
}
