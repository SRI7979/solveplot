"use client";

import Link from "next/link";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import StudyIllustration from "@/components/cloud/StudyIllustration";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { ArrowRight, CircleX, LockKeyhole, BarChart3, Bookmark, Search, Shuffle, X } from "lucide-react";
import { useGuestAuth } from "@/components/guest-auth-provider";
import { useQuestionBankProgress, resumeOrStartBankAttempt, saveBankResume, getBankMetrics } from "@/components/use-question-bank-progress";
import type { BankQuestionSummary, BankSkill, QuestionBankQuestion } from "@/lib/question-bank-types";
import { saveBankSession, type BankPracticeSession } from "@/lib/question-bank-session";
import BankMenu from "./bank-menu";
import BankSubjects from "./bank-subjects";
import BankDifficultyFilter from "./bank-difficulty-filter";
import { defaultBankFilters, linkedBankFilters, filterBankCatalog, type BankFilters } from "@/lib/question-bank-filters";
import BankPracticeLoading from "./bank-practice-loading";
import BankStats, { BankActivity } from "./bank-stats";
import difficultyTile from "@/components/difficulty-tile.module.css";
import DifficultyMeter from "./difficulty-meter";
import { bankStatuses } from "./bank-status";
import BankDiagram from "./bank-diagram";
import { domainDetails, skillDescriptions } from "./bank-catalog-content";
import styles from "./bank-catalog.module.css";

const loadExercise = () => import("./bank-exercise");
const BankExercise = lazy(loadExercise);
// Start fetching the player on intent, leaving catalog-only visits lightweight.
function warmPractice() {
  void loadExercise().catch(() => { /* The player can retry the import on click. */ });
}
const practiceIntent = { onPointerEnter: warmPractice, onFocus: warmPractice };

export type BankProps = { questions: QuestionBankQuestion[]; catalog: BankQuestionSummary[]; skills: BankSkill[]; scope: string; reviewOnly?: boolean; initialSkillId?: string; linkedQuestionId?: string };
type Session = BankPracticeSession;

const PROGRESS = ["All questions", "Unanswered", "Previously answered", "Previously incorrect", "Bookmarked"];

function shuffledIds(ids: string[]) {
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
function plural(count: number, word: string) { return `${count} ${word}${count === 1 ? "" : "s"}`; }



function SolvedIllustration() {
  return <svg className={styles.solvedArt} viewBox="0 0 126 94" fill="none"
    role="img" aria-label="Solved correctly" focusable="false"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <g transform="rotate(-9 64 48)">
      <path d="m30 20-5 57a4 4 0 0 0 4 4l62 4a4 4 0 0 0 4-4l1-9" />
      <rect x="32" y="13" width="65" height="64" rx="5" />
      <path d="M33 27h63M43 10v8m11-8v8m11-8v8m11-8v8m11-8v8M42 66h16" />
      <path className={styles.checkInk} strokeWidth="3.5" d="m49 47 12 12 22-23" />
    </g>
    <path className={styles.checkInk} d="m102 18 4-6m0 13 7-2" />
  </svg>;
}

export default function QuestionBank({ questions, catalog, skills, scope, reviewOnly = false, initialSkillId, linkedQuestionId }: BankProps) {
  const { requireSignIn, isGuest } = useGuestAuth();
  const router = useRouter();
  const { progress } = useQuestionBankProgress(scope);
  const catalogIds = useMemo(() => catalog.map(q => q.id), [catalog]);
  const [filters, setFilters] = useState<BankFilters>(() => linkedBankFilters(skills, initialSkillId, reviewOnly));
  const { selectedSkills: selected, difficulties, completion, search } = filters;
  const [order, setOrder] = useState("Topic order");
  function updateFilter<K extends keyof BankFilters>(key: K, value: BankFilters[K]) {
    setFilters(current => ({ ...current, [key]: value }));
  }
  const searchInput = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const metrics = getBankMetrics(progress);
  const statuses = bankStatuses(progress);
  const skillTitle = (id: string) => skills.find(s => s.id === id)?.title ?? "";
  const available = filterBankCatalog(catalog, skills, progress, filters);

  function open(ids: string[], index = 0, attempts: Record<string, string> = {}, resumeId?: string, stopwatchEnabled = session?.stopwatchEnabled ?? false) {
    const id = ids[index];
    if (!id) return;
    if (!questions.some(q => q.id === id)) { requireSignIn("bank", "/question-bank"); return; }
    // Keep an in-progress answer and timer when returning after closing or reloading practice.
    const existingId = resumeId ?? attempts[id];
    const attemptId = existingId && progress.attempts[existingId]?.questionId === id ? existingId : resumeOrStartBankAttempt(scope, id);
    saveBankResume(scope, { questionId: id, attemptId });
    const next = { ids, index, attempts: { ...attempts, [id]: attemptId }, stopwatchEnabled };
    saveBankSession(scope, next, catalogIds);
    setSession(next);
  }
  function start(rows: BankQuestionSummary[] = available, first?: string, random = false) {
    const orderedIds = rows.map(q => q.id);
    const ids = (random || order === "Random") && !first ? shuffledIds(orderedIds) : orderedIds;
    if (isGuest && !first && ids.includes("qb-001")) { ids.splice(ids.indexOf("qb-001"), 1); ids.unshift("qb-001"); }
    open(ids, first ? Math.max(0, ids.indexOf(first)) : 0);
  }
  function reset() { setFilters(defaultBankFilters()); setOrder("Topic order"); }

  const openedLink = useRef<string | null>(null);
  const enterLinkedQuestion = useEffectEvent((id: string) => open([id]));
  useEffect(() => {
    if (linkedQuestionId && openedLink.current !== linkedQuestionId) {
      openedLink.current = linkedQuestionId;
      enterLinkedQuestion(linkedQuestionId);
    }
  }, [linkedQuestionId]);

  function exitPractice() {
    if (linkedQuestionId) router.replace("/question-bank", { scroll: false });
    else setSession(null);
  }
  if (linkedQuestionId && !session) return <BankPracticeLoading onExit={exitPractice} />;

  const question = session ? questions.find(q => q.id === session.ids[session.index]) : null;
  if (session && question) return <Suspense fallback={<BankPracticeLoading onExit={exitPractice} />}><BankExercise key={`${scope}:${session.attempts[question.id]}`} question={question} skillTitle={skillTitle(question.skillId)} scope={scope}
    attemptId={session.attempts[question.id]} position={session.index + 1} total={session.ids.length}
    items={session.ids.map(id => ({ id, locked: !questions.some(q => q.id === id), attemptId: session.attempts[id] }))}
    stopwatchEnabled={session.stopwatchEnabled} onStopwatchEnabledChange={enabled => {
      const next = { ...session, stopwatchEnabled: enabled };
      saveBankSession(scope, next, catalogIds); setSession(next);
    }}
    onJump={index => open(session.ids, index, session.attempts)} onExit={exitPractice}
    onBack={session.index > 0 ? () => open(session.ids, session.index - 1, session.attempts) : undefined}
    onNext={session.index + 1 < session.ids.length ? () => open(session.ids, session.index + 1, session.attempts) : undefined} /></Suspense>;
  return <div>
    <WorkspaceBanner tone={reviewOnly ? "iris" : "azure"} title={reviewOnly ? "Saved questions" : "Question bank"}
      description={`${catalog.length} SAT Math questions across ${skills.length} skills`}
      illustration={<StudyIllustration subject="bank" />}>
      <button {...practiceIntent} disabled={!available.length} onClick={() => start(available, undefined, true)}><Shuffle size={16} />Random practice</button>
      <Link href="/question-bank/analytics" aria-label="Your progress"><BarChart3 size={16} />Progress</Link>
    </WorkspaceBanner>
    <div className={styles.page}>
      <section className={styles.library} aria-labelledby="bank-library-heading">
        <div className={styles.sectionHeading}>
          <h2 id="bank-library-heading">Questions <span className={styles.total} role="status" aria-label={plural(available.length, "question")}>{available.length}</span></h2>
          {(selected.length > 0 || difficulties.length > 0 || search || completion !== "All questions" || order !== "Topic order") &&
            <button className={styles.reset} onClick={reset}>Clear filters<X size={14} /></button>}
          <button className={styles.primaryButton} {...practiceIntent} disabled={!available.length} onClick={() => start()}>Start practice<ArrowRight size={17} /></button>
        </div>
        <div className={styles.filters}>
          <div className={styles.search} data-textbox><Search size={19} aria-hidden="true" /><input ref={searchInput} type="search" value={search} onChange={event => updateFilter("search", event.target.value)} placeholder="Search questions or skills" aria-label="Search questions or skills" />
            {search && <button type="button" className={styles.clearSearch} aria-label="Clear search" onClick={() => { updateFilter("search", ""); searchInput.current?.focus(); }}><X size={17} /></button>}
          </div>
          <BankDifficultyFilter value={difficulties} onChange={value => updateFilter("difficulties", value)} />
          <div className={styles.filterMenus}>
            <BankMenu icon={null} label="Status" displayLabel={completion === "Previously answered" ? "Answered" : completion === "Previously incorrect" ? "Incorrect" : completion} value={completion} options={PROGRESS.map(value => ({ value }))} onSelect={value => updateFilter("completion", value)} />
            <BankMenu icon={null} label="Practice order" displayLabel={order} value={order} options={[{ value: "Topic order" }, { value: "Random" }]} onSelect={setOrder} />
          </div>
        </div>
        <BankSubjects skills={skills} catalog={catalog} progress={progress} selected={selected} onChange={value => updateFilter("selectedSkills", value)} />
        <div className={styles.questionList} aria-label="Matching questions">
          {available.map(q => {
            const skill = skills.find(skill => skill.id === q.skillId);
            if (!skill) return null;
            const status = statuses.get(q.id);
            const locked = !questions.some(question => question.id === q.id);
            const bookmarked = Boolean(progress.annotations[q.id]?.review);
            return <article key={q.id} className={styles.questionCard + " " + difficultyTile.tile} data-difficulty={q.difficulty} data-solved={status === "correct"}>
              <div className={styles.questionArt} data-tone={domainDetails[skill.domain].tone}><BankDiagram domain={skill.domain} skill={skill.id} /></div>
              <div className={styles.questionCopy}>
                <p className={styles.questionMeta}>{domainDetails[skill.domain].title}<span aria-hidden="true">·</span>{skill.title}</p>
                <h3>{q.title}</h3>
                <p className={styles.questionDescription}>{skillDescriptions[q.skillId] ?? `Practice ${skill.title.toLowerCase()}.`}</p>
                <div className={styles.questionTags}>
                  <span className={styles.difficulty}><DifficultyMeter difficulty={q.difficulty} /></span>
                  {status !== "correct" && <span className={styles.status} data-status={status ?? "new"}>
                    {status === "incorrect" ? <><CircleX size={14} />Try again</> : "Not attempted"}
                  </span>}
                  {bookmarked && <span className={styles.status}><Bookmark size={14} />Saved</span>}
                </div>
              </div>
              {status === "correct" && <SolvedIllustration />}
              <button {...(!locked && practiceIntent)} className={styles.practiceButton} onClick={() => start(available, q.id)} aria-label={`${locked ? "Sign in to practice" : "Practice"}: ${q.title}`}>{locked ? <LockKeyhole size={15} /> : null}{status ? "Review" : "Practice"}<ArrowRight size={17} /></button>
            </article>;
          })}
          {!available.length && <div className={styles.empty}><Search size={25} /><h3>No matching questions</h3><p>Try another search or clear your filters.</p><button className={styles.secondaryButton} onClick={reset}>Clear filters</button></div>}
        </div>
      </section>
      <section className={styles.activity} aria-label="Practice progress"><div className={styles.sectionHeading}><h2>Your practice</h2><Link href="/question-bank/analytics">View analytics<ArrowRight size={16} /></Link></div><BankStats metrics={metrics} compact />{metrics.attempted ? <BankActivity progress={progress} /> : <p className={styles.emptyActivity}>Check your first answer to start your activity trend.</p>}</section>
      <p className={styles.reviewNote}>Original SolvePlot practice questions</p>
    </div>
  </div>;
}
