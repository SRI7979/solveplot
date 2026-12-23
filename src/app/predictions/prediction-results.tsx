"use client";

import AskCoach from "@/components/study/ask-coach";
import ReviewQuestion from "@/components/study/review-question";
import { RemixButton } from "@/components/study/remix-button";
import { mathItem } from "@/lib/study-tools";
import { tutorDraft } from "@/lib/practice-insights";
import study from "@/components/study/study.module.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Bookmark, ChartColumn, Check, ChevronDown, Clock3, Flag, Gauge, Info, ListChecks, Minus, RotateCcw, Sigma, SquareFunction, Target, Triangle, X, type LucideIcon } from "lucide-react";
import MathText from "@/components/math-text";
import { BANK_SKILLS } from "@/lib/question-bank-skills";
import type { BankDomain } from "@/lib/question-bank-types";
import type { ModuleAttempt } from "@/lib/prediction-attempt";
import {
  domainOf, MODULE_CEILING, MODULE_FLOOR, summarizeModule, summarizeSection, type DomainLine, type Outcome,
} from "@/lib/prediction-score";
import { MODULE_MINUTES, type PredictionForm, type PredictionQuestion } from "@/lib/predictions";
import { WorkedSolution } from "./prediction-exam";
import { DOMAIN_TONE, type PredictionTone } from "./prediction-art";
import styles from "./prediction-results.module.css";

export type ResultPart = {
  form: PredictionForm;
  /** "Module 1" in a section, the module's own name when taken alone. */
  label: string;
  /** What the module is, for example "Standard route". */
  kind: string | null;
  questions: PredictionQuestion[];
  attempt: ModuleAttempt;
};

const OUTCOME_LABEL: Record<Outcome, string> = { correct: "Correct", incorrect: "Incorrect", unanswered: "Unanswered" };
const DOMAIN_ICON: Record<BankDomain, LucideIcon> = {
  "Algebra": Sigma,
  "Advanced Math": SquareFunction,
  "Problem-Solving and Data Analysis": ChartColumn,
  "Geometry and Trigonometry": Triangle,
};
const LEVELS = ["Easy", "Medium", "Hard"] as const;

export const clock = (seconds: number) => Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const percent = (part: number, whole: number) => whole ? Math.round(part / whole * 100) : 0;

/** Counts up to the target once, so the number lands as the scale fills. Reduced motion shows it at once. */
function useCountUp(target: number, from: number, ms = 1400) {
  const [value, setValue] = useState(from);
  useEffect(() => {
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = instant ? 1 : Math.min(1, (now - began - 200) / ms);
      const eased = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, from, ms]);
  return value;
}

function leanSentence(lines: DomainLine[], carried: DomainLine | null, heldBack: DomainLine | null, correct: number, total: number): string {
  if (correct === total) return "Every question was right, in every domain.";
  if (correct === 0) return heldBack ? `${heldBack.label} left the most points open, ${heldBack.missed} of them.` : "Answer a few questions and your strengths will show here.";
  const parts: string[] = [];
  if (carried) parts.push(`${carried.label} carried your score, with ${carried.correct} of ${carried.total} right.`);
  if (heldBack) parts.push(`${heldBack.label} held it back by ${heldBack.missed} points.`);
  return parts.join(" ") || (lines[0] ? `${lines[0].label} led the way.` : "");
}

/** One block per question, coloured by outcome, so every bar on the page reads the same way. */
function Segments({ outcomes, label }: { outcomes: Outcome[]; label: string }) {
  return <div className={styles.segments} role="img" aria-label={label}>
    {outcomes.map((outcome, index) => <span key={index} data-status={outcome} />)}
  </div>;
}

function ScoreScale({ score, floor, ceiling }: { score: number; floor: number; ceiling: number }) {
  const at = Math.max(0, Math.min(1, (score - floor) / (ceiling - floor)));
  const middle = Math.round((floor + ceiling) / 2);
  return <div className={styles.scale} style={{ "--at": at } as CSSProperties} aria-hidden="true">
    <div className={styles.scaleTrack}><i className={styles.scaleFill} /><i className={styles.scaleKnob} /></div>
    <div className={styles.scaleTicks}><span>{floor}</span><span>{middle}</span><span>{ceiling}</span></div>
  </div>;
}

function Facts({ items }: { items: { icon: LucideIcon; tone: PredictionTone; label: string; value: string; note: string }[] }) {
  return <dl className={styles.facts}>{items.map(({ icon: Icon, tone, label, value, note }) =>
    <div key={label} data-tone={tone}>
      <dt><Icon size={15} aria-hidden="true" />{label}</dt>
      <dd><strong>{value}</strong><small>{note}</small></dd>
    </div>)}
  </dl>;
}

function DomainRows({ lines, outcomes, carried, heldBack }: {
  lines: DomainLine[]; outcomes: Record<string, Outcome[]>; carried: DomainLine | null; heldBack: DomainLine | null;
}) {
  return <ul className={styles.domains}>{lines.map(line => {
    const Icon = DOMAIN_ICON[line.domain];
    const strength = line === carried;
    const focus = line === heldBack;
    return <li key={line.domain} data-tone={DOMAIN_TONE[line.domain]}>
      <div className={styles.domainTop}>
        <Icon size={17} aria-hidden="true" />
        <div><strong>{line.label}</strong>{(strength || focus) && <small>{strength ? "Strongest domain" : "Most points available"}</small>}</div>
      </div>
      <div className={styles.domainScore}>
        <p><span>{line.correct} / {line.total} correct</span><b>{percent(line.correct, line.total)}%</b></p>
        <Segments outcomes={outcomes[line.domain] ?? []} label={`${line.label}: ${line.correct} of ${line.total} correct`} />
      </div>
      <div className={styles.domainPoints}><strong>+{line.earned} points</strong><small>{line.missed} left open</small></div>
    </li>;
  })}</ul>;
}

export default function PredictionResults({ title, parts, onRetake, retakeLabel }: {
  title: string; parts: ResultPart[]; onRetake: () => void; retakeLabel: string;
}) {
  const results = useMemo(() => parts.map(part => summarizeModule(part.questions, part.attempt, MODULE_MINUTES)), [parts]);
  const section = useMemo(() => summarizeSection(parts.map((part, index) => ({ questions: part.questions, result: results[index] }))), [parts, results]);
  const domainOutcomes = useMemo(() => {
    const map: Record<string, Outcome[]> = {};
    parts.forEach((part, partIndex) => part.questions.forEach((question, index) => {
      (map[domainOf(question)] ??= []).push(results[partIndex].outcomes[index]);
    }));
    return map;
  }, [parts, results]);
  const floor = MODULE_FLOOR * parts.length;
  const ceiling = MODULE_CEILING * parts.length;
  const shown = useCountUp(section.score, floor);
  const answered = section.total - results.reduce((sum, result) => sum + result.unanswered, 0);
  const flagged = parts.reduce((sum, part) => sum + part.attempt.marked.length, 0);
  const isSection = parts.length === 2;
  const heading = useRef<HTMLHeadingElement>(null);
  const [filter, setFilter] = useState<"all" | "missed" | "marked">("all");
  const [open, setOpen] = useState<string[]>([]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  const rows = parts.flatMap((part, partIndex) => part.questions.map((question, index) => ({
    part, partIndex, question, index,
    answer: part.attempt.answers[question.id] ?? "",
    outcome: results[partIndex].outcomes[index],
    marked: part.attempt.marked.includes(question.id),
  })));
  const skillsToReview = BANK_SKILLS.flatMap(skill => {
    const attempted = rows.filter(row => row.question.skillId === skill.id && row.outcome !== "unanswered");
    const missed = attempted.find(row => row.outcome === "incorrect");
    if (!missed) return [];
    const correct = attempted.filter(row => row.outcome === "correct").length;
    return [{ title: skill.title, correct, total: attempted.length, accuracy: correct / attempted.length, reviewId: missed.question.id }];
  }).sort((a, b) => a.accuracy - b.accuracy || b.total - a.total).slice(0, 4);
  const counts = { all: rows.length, missed: rows.filter(row => row.outcome !== "correct").length, marked: flagged };
  const toggle = (id: string) => setOpen(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  function reveal(id: string) {
    setFilter("all");
    setOpen(list => list.includes(id) ? list : [...list, id]);
    requestAnimationFrame(() => {
      const item = document.getElementById("review-" + id);
      item?.querySelector("button")?.focus({ preventScroll: true });
      item?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }
  const pace = section.seconds === null || answered === 0 ? null : Math.round(section.seconds / answered);
  const allowed = parts.length * MODULE_MINUTES * 60;

  return <div className={styles.page}>
    <Link className={styles.back} href="/practice-tests" prefetch={false}><ArrowLeft size={16} aria-hidden="true" /> Practice tests</Link>

    <header className={styles.heading}>
      <h1 ref={heading} tabIndex={-1}>{title} results</h1>
      <div className={styles.actions}>
        <a className={styles.primary} href="#review-heading"><ListChecks size={16} aria-hidden="true" />Review answers</a>
        <button type="button" className={styles.secondary} onClick={onRetake}><RotateCcw size={15} aria-hidden="true" />{retakeLabel}</button>
      </div>
    </header>
    <div className={styles.summary}>
      <section className={styles.scoreBlock} aria-label="Score estimate">
        <p className={styles.scoreLabel}>Estimated {isSection ? "Math section" : "module"} score</p>
        <p className={styles.score} aria-label={`Estimated score ${section.score} out of ${ceiling}`}>
          <b aria-hidden="true">{shown}</b><span aria-hidden="true">/ {ceiling}</span>
        </p>
        <ScoreScale score={section.score} floor={floor} ceiling={ceiling} />
      </section>
      <p className={styles.estimate}><Info size={16} aria-hidden="true" /><span>Practice estimate. Each module earns 100–400 points based on the share answered correctly.</span></p>
    </div>
    <Facts items={[
      { icon: Target, tone: "teal", label: "Accuracy", value: `${percent(section.correct, section.total)}%`, note: `${section.correct} of ${section.total} correct` },
      { icon: Clock3, tone: "blue", label: "Time used", value: section.seconds === null ? "—" : clock(section.seconds), note: section.seconds === null ? "Not recorded" : `of ${clock(allowed)}` },
      { icon: Gauge, tone: "violet", label: "Average pace", value: pace === null ? "—" : `${pace}s`, note: pace !== null ? "per answered question" : answered === 0 ? "Nothing answered" : "Not recorded" },
      { icon: Flag, tone: "amber", label: "Flagged", value: String(flagged), note: flagged === 1 ? "question for review" : "questions for review" },
    ]} />

    <section aria-labelledby="modules-heading" className={styles.block}>
      <div className={styles.blockHead}><h2 id="modules-heading">{isSection ? "Score by module" : "Question by question"}</h2>
        <p>{isSection ? "Each module is scored from 100 to 400. Select a question to jump to its review." : "Select a question to jump to its review."}</p></div>
      <div className={styles.parts} data-count={parts.length}>{parts.map((part, partIndex) => {
        const result = results[partIndex];
        return <article key={part.form} className={styles.part}>
          <header>
            <div><h3>{part.label}</h3>{part.kind && <span>{part.kind}</span>}</div>
            <p className={styles.partScore}><b>{result.score}</b><span>/ {MODULE_CEILING}</span></p>
          </header>
          <ul className={styles.tally} aria-label={`${part.label} tally`}>
            <li data-status="correct"><Check size={14} strokeWidth={3} aria-hidden="true" />{result.correct} correct</li>
            <li data-status="incorrect"><X size={14} strokeWidth={3} aria-hidden="true" />{result.incorrect} incorrect</li>
            {result.unanswered > 0 && <li data-status="unanswered"><Minus size={14} strokeWidth={3} aria-hidden="true" />{plural(result.unanswered, "blank")}</li>}
            {result.seconds !== null && <li data-status="time"><Clock3 size={14} strokeWidth={2.6} aria-hidden="true" />{clock(result.seconds)}</li>}
          </ul>
          <ol className={styles.grid} aria-label={`Result for each question in ${part.label}`}>{part.questions.map((question, index) =>
            <li key={question.id}><button type="button" data-status={result.outcomes[index]} aria-label={`Question ${index + 1}, ${OUTCOME_LABEL[result.outcomes[index]].toLowerCase()}. Show review.`} onClick={() => reveal(question.id)}>{index + 1}</button></li>)}
          </ol>
          <ul className={styles.levels} aria-label={`${part.label} by difficulty`}>{LEVELS.map(level => {
            const { correct, total } = result.byDifficulty[level];
            const levelOutcomes = part.questions.flatMap((question, index) => question.difficulty === level ? [result.outcomes[index]] : []);
            return <li key={level}><span>{level}</span><Segments outcomes={levelOutcomes} label={`${level}: ${correct} of ${total} correct`} /><b>{correct}/{total}</b></li>;
          })}</ul>
        </article>;
      })}</div>
    </section>

    {skillsToReview.length > 0 && <section className={styles.block} aria-labelledby="skills-heading">
      <div className={styles.blockHead}><h2 id="skills-heading">Skills to practice</h2>
        <p>Your lowest accuracy across attempted questions. Select a skill to review a missed question.</p></div>
      <ul className={styles.skills}>{skillsToReview.map(skill =>
        <li key={skill.reviewId}><button type="button" onClick={() => reveal(skill.reviewId)}>
          <span className={styles.skillTitle}>{skill.title}<ArrowRight size={15} aria-hidden="true" /></span>
          <span className={styles.skillMetric}><span>{skill.correct} of {skill.total} correct</span><b>{percent(skill.correct, skill.total)}%</b></span>
          <span className={styles.skillTrack} aria-hidden="true"><i style={{ width: skill.accuracy * 100 + "%" }} /></span>
        </button></li>)}</ul>
    </section>}

    <section aria-labelledby="lean-heading" className={styles.block}>
      <div className={styles.blockHead}><h2 id="lean-heading">Score by domain</h2>
        <p>{leanSentence(section.lines, section.lean.carried, section.lean.heldBack, section.correct, section.total)}</p></div>
      <DomainRows lines={section.lines} outcomes={domainOutcomes} carried={section.lean.carried} heldBack={section.lean.heldBack} />
      <ul className={styles.key} aria-hidden="true"><li data-status="correct">Correct</li><li data-status="incorrect">Incorrect</li><li data-status="unanswered">Blank</li></ul>
    </section>

    <AskCoach label="Review my results with Tutor" question={[
      "Review these SAT Math practice results and suggest two focused drills.",
      ...section.lines.map(line=>line.label + " " + line.correct + "/" + line.total + " correct"),
      "Unanswered " + rows.filter(r=>r.outcome==="unanswered").length,
      pace ? "Average seconds per answer " + pace : "",
      ...skillsToReview.map(skill => skill.title + " " + skill.correct + "/" + skill.total),
    ].join("\n")} />

    <section aria-labelledby="review-heading" className={styles.review}>
      <div className={styles.reviewHead}>
        <h2 id="review-heading">Review your answers</h2>
        <div className={styles.filters} role="group" data-slide-track="" aria-label="Filter the review">{(["all", "missed", "marked"] as const).map(name =>
          <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name === "all" ? "All" : name === "missed" ? "Missed" : "Flagged"}<span>{counts[name]}</span></button>)}
        </div>
      </div>
      {parts.map((part, partIndex) => {
        const shownRows = rows.filter(row => row.partIndex === partIndex && (filter === "all" || (filter === "missed" ? row.outcome !== "correct" : row.marked)));
        return <div key={part.form} className={styles.group}>
          {isSection && <h3 className={styles.groupTitle}>{part.label}{part.kind && <span>{part.kind}</span>}</h3>}
          {shownRows.length === 0 && <p className={styles.none} role="status">{filter === "marked" ? "You did not flag any questions here." : "Nothing missed here. Every question was answered correctly."}</p>}
          <ul className={styles.items}>{shownRows.map(({ question, index, answer, outcome, marked }) => {
            const expanded = open.includes(question.id);
            return <li key={question.id} id={"review-" + question.id} className={styles.item} data-status={outcome}>
              <button type="button" className={styles.itemHead} aria-expanded={expanded} aria-controls={"detail-" + question.id} onClick={() => toggle(question.id)}>
                <span className={styles.itemNumber} data-status={outcome}>{index + 1}</span>
                <span className={styles.itemTitle}><strong>{question.title}</strong><small>{question.topic}</small></span>
                {marked && <Bookmark className={styles.flag} size={16} fill="currentColor" aria-label="Flagged for review" />}
                <span className={styles.level} data-level={question.difficulty}>{question.difficulty}</span>
                <span className={styles.badge} data-status={outcome}>{outcome === "correct" ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : outcome === "incorrect" ? <X size={14} strokeWidth={3} aria-hidden="true" /> : <Minus size={14} strokeWidth={3} aria-hidden="true" />}{OUTCOME_LABEL[outcome]}</span>
                <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
              </button>
              {expanded && <div id={"detail-" + question.id} className={styles.itemBody}>
                <ReviewQuestion item={mathItem(question)} number={index + 1} given={answer} />
                {outcome !== "correct" && <p className={styles.yours}><span>Your answer</span>{answer.trim() ? <b><MathText>{answer}</MathText></b> : <em>No answer</em>}</p>}
                <WorkedSolution question={question} result={outcome === "correct" ? "correct" : "solution"} />
                <div className={study.row}>
                  <RemixButton item={mathItem(question)} />
                  <AskCoach label={outcome==="incorrect" ? "Explain my mistake" : "Ask AI"}
                    question={tutorDraft(mathItem(question), outcome==="incorrect" ? "mistake" : "method", answer)} />
                  <Link className={styles.practice} href={"/practice-tests?question=" + question.id} prefetch={false}>Practice this question with the calculator</Link>
                </div>
              </div>}
            </li>;
          })}</ul>
        </div>;
      })}
    </section>
  </div>;
}
