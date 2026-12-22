"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronUp } from "lucide-react";
import MathText from "@/components/math-text";
import { useTutor } from "@/components/tutor-panel";
import type { BankHelpTab } from "../question-bank/bank-help-panel";
import { gradeBankAnswer } from "@/lib/question-bank-answer";
import type { PredictionQuestion } from "@/lib/predictions";
import { HintIcon, SolutionIcon, SolvePlotTutorIcon } from "../question-bank/bank-icons";
import DifficultyMeter from "../question-bank/difficulty-meter";
import bank from "../question-bank/bank-exercise.module.css";
import { AnswerChoices, CrossOutToggle, ExamFrame, ExamModal, NumericAnswer, QuestionNavigator, WorkedSolution, type ChoiceState } from "./prediction-exam";
import { predictionArt } from "./prediction-art";
import styles from "./prediction-exam.module.css";

type PracticeEntry = { answer: string; correct?: boolean };
const subscribeMount = () => () => {};
function readPractice(key: string): PracticeEntry | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (typeof value?.answer === "string" && value.answer.length <= 200 &&
        (value.correct === undefined || typeof value.correct === "boolean")) return value;
  } catch { /* Storage is optional. */ }
}

const href = (id: string) => "/practice-tests?question=" + id;

/**
 * One question at a time, untimed, laid out like a question bank question. Checking marks the answer;
 * the hint and the worked Desmos solution are deliberate reveals. Previous, Next and the navigator
 * stay inside the question's own module.
 */
export default function PredictionPractice({ scope, question, ids, moduleTitle }: { scope: string; question: PredictionQuestion; ids: string[]; moduleTitle: string }) {
  const router = useRouter();
  const inputId = useId();
  const navId = useId();
  const navTrigger = useRef<HTMLButtonElement>(null);
  // Untimed work is separate from scored attempts and belongs to this account and tab.
  const prefix = "solveplot:practice:v1:" + scope + ":";
  const mounted = useSyncExternalStore(subscribeMount, () => true, () => false);
  const saved = useMemo(() => new Map(ids.map(id => [id, mounted ? readPractice(prefix + id) : undefined])), [ids, mounted, prefix]);
  const [draft, setDraft] = useState<PracticeEntry>();
  const entry = draft ?? saved.get(question.id);
  const answer = entry?.answer ?? "";
  const checked = entry?.correct === undefined ? null : entry;
  function saveEntry(next: PracticeEntry) {
    setDraft(next);
    try { sessionStorage.setItem(prefix + question.id, JSON.stringify(next)); }
    catch { /* The current question still works without storage. */ }
  }
  const [revealed, setRevealed] = useState(false);
  const [crossOut, setCrossOut] = useState(false);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [navOpen, setNavOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  const tutor = useTutor({ kind: "bank", questionId: question.id });
  const askButton = useRef<HTMLButtonElement>(null);
  const [helpTab, setHelpTab] = useState<BankHelpTab | null>(null);
  function openHelp(tab: BankHelpTab) {
    if (tab === "tutor" && tutor.view.status === "idle") tutor.open({ kind: "text", text: question.prompt }, "this prediction question");
    setHelpTab(tab);
  }
  function closeHelp() {
    setHelpTab(null);
    requestAnimationFrame(() => askButton.current?.focus({ preventScroll: true }));
  }

  const position = ids.indexOf(question.id) + 1;
  const prevId = ids[position - 2];
  const nextId = ids[position];
  // A changed answer is a new attempt: its mark and feedback clear until it is checked again.
  const current = checked && checked.answer === answer ? checked : null;
  const solved = current?.correct === true;
  const showWork = solved || revealed;
  const result = current ? (current.correct ? "correct" : "incorrect") : undefined;
  const stateOf = (choice: string): ChoiceState => showWork && choice === question.answer ? "correct"
    : current && answer === choice ? (current.correct ? "correct" : "incorrect") : undefined;
  function setAnswer(value: string) {
    saveEntry({ answer: value });
  }
  function check() { if (answer.trim()) saveEntry({ answer, correct: gradeBankAnswer(question, answer) }); }
  function closeNavigator(returnFocus: boolean) { setNavOpen(false); if (returnFocus) navTrigger.current?.focus(); }

  const art = predictionArt(question.skillId);
  return <ExamFrame heading={`Question ${position} of ${ids.length}`} title={moduleTitle} calculatorKey={"prediction:" + scope + ":" + question.id}
    exit={<Link className={bank.exitButton} href="/practice-tests" prefetch={false} aria-label="Back to Practice tests"><ArrowLeft size={19} /></Link>}
    overlays={hintOpen && <ExamModal title="A hint" onClose={() => setHintOpen(false)}>
      <p><MathText>{question.hint}</MathText></p>
      <button type="button" className={bank.primary} onClick={() => setHintOpen(false)}>Keep practicing</button>
    </ExamModal>}
    onEscape={() => router.push("/practice-tests")} question={question} correct={solved} center={null}
    help={{ tab: helpTab, tutor, onTabChange: openHelp, onClose: closeHelp }}
    directions={<p>Choose an answer or enter a number, then select <strong>Check answer</strong>. Change your answer and check again as often as you like, and open the solution whenever you want to see the method. Practice is untimed.</p>}
    footer={<>
      <div className={bank.footerNavigation}>
        {prevId
          ? <Link className={bank.stepButton} href={href(prevId)} prefetch={false} aria-label="Previous question"><ArrowLeft size={17} /><span>Previous</span></Link>
          : <button type="button" className={bank.stepButton} disabled aria-label="Previous question"><ArrowLeft size={17} /><span>Previous</span></button>}
        <button ref={navTrigger} type="button" className={bank.navigatorButton} aria-expanded={navOpen} aria-controls={navOpen ? navId : undefined} onClick={() => setNavOpen(open => !open)}>
          <span><span className={bank.navLabel}>Question </span>{position} of {ids.length}</span><ChevronUp size={16} className={bank.navChevron} aria-hidden="true" />
        </button>
      </div>
      <div className={bank.helpers} aria-label="Question help">
        <button type="button" ref={askButton} className={bank.quietButton} data-help="tutor" aria-expanded={helpTab === "tutor"}
          onClick={() => helpTab === "tutor" ? closeHelp() : openHelp("tutor")}><SolvePlotTutorIcon size={21} /><span>Ask AI</span></button>
        <button type="button" className={bank.quietButton} data-help="hint" onClick={() => setHintOpen(true)}><HintIcon size={21} /><span>Hint</span></button>
        <button type="button" className={bank.quietButton} data-help="solution" aria-expanded={helpTab ? helpTab === "solution" : showWork} disabled={solved && !helpTab} onClick={() => {
          if (helpTab === "solution") closeHelp();
          else if (helpTab) openHelp("solution");
          else setRevealed(value => !value);
        }}>
          <SolutionIcon size={21} /><span>{(helpTab ? helpTab === "solution" : showWork) ? "Hide solution" : "Solution"}</span></button>
      </div>
      <div className={bank.footerActions}>
        <button type="button" className={bank.primary} disabled={!answer.trim() || solved} onClick={check}>{solved ? <><Check size={17} /><span>Checked</span></> : "Check answer"}</button>
        <Link className={bank.nextButton} href={nextId ? href(nextId) : "/practice-tests"} prefetch={false}>{nextId ? "Next" : "Finish"}<ArrowRight size={17} /></Link>
      </div>
      {navOpen && <QuestionNavigator id={navId} title={`Questions in ${moduleTitle}`} triggerRef={navTrigger} onClose={closeNavigator}
        items={ids.map((id, index) => {
          const active = id === question.id;
          const response = active ? entry : saved.get(id);
          const status = response?.correct !== undefined ? (response.correct ? "correct" : "incorrect")
            : response?.answer.trim() ? "answered" : "new";
          return { id, status, label: ["Question " + (index + 1), active && "current", status === "new" ? "unanswered" : status].filter(Boolean).join(", "), current: active };
        })}
        onPick={index => { closeNavigator(false); if (ids[index] !== question.id) router.push(href(ids[index])); }} />}
    </>}>{prompt =>
    <article className={bank.question} data-flash={solved || undefined}>
      <div className={bank.questionTop}>
        <span className={bank.questionNumber}>{position}</span>
        <span className={styles.topic} data-tone={art.tone}><i aria-hidden="true" />{question.topic}</span>
        <span className={`${bank.difficulty} ${styles.difficulty}`}><DifficultyMeter difficulty={question.difficulty} /></span>
        {question.choices && <CrossOutToggle pressed={crossOut} onToggle={() => setCrossOut(value => !value)} />}
      </div>
      <h2 className={bank.srOnly}>{question.title}</h2>
      {prompt}
      <div className={bank.answerArea}>
        {question.choices
          ? <AnswerChoices question={question} name={"answer-" + question.id} value={answer} onChange={setAnswer} stateOf={stateOf} crossOut={crossOut} eliminated={eliminated}
            onEliminate={choice => setEliminated(list => list.includes(choice) ? list.filter(item => item !== choice) : [...list, choice])} />
          : <NumericAnswer id={inputId} value={answer} onChange={setAnswer} onSubmit={check} result={result} />}
      </div>
      <div className={styles.live} aria-live="polite">
        {result === "incorrect" && !showWork && <div className={styles.nudge}>
          <p><strong>Not quite.</strong> Change your answer and check again, or open the worked solution.</p>
          <button type="button" className={bank.quietButton} data-help="solution" onClick={() => setRevealed(true)}><SolutionIcon size={19} /><span>Show solution</span></button>
        </div>}
        {showWork && !helpTab && <WorkedSolution question={question} result={solved ? "correct" : "solution"} />}
      </div>
    </article>}
  </ExamFrame>;
}
