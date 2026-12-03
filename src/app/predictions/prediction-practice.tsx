"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronUp } from "lucide-react";
import MathText from "@/components/math-text";
import { gradeBankAnswer } from "@/lib/question-bank-answer";
import type { PredictionQuestion } from "@/lib/predictions";
import { SolutionIcon } from "../question-bank/bank-icons";
import DifficultyMeter from "../question-bank/difficulty-meter";
import bank from "../question-bank/bank-exercise.module.css";
import { AnswerChoices, CrossOutToggle, ExamFrame, NumericAnswer, QuestionNavigator, WorkedSolution, type ChoiceState } from "./prediction-exam";
import { predictionArt } from "./prediction-art";
import styles from "./prediction-exam.module.css";

const href = (id: string) => "/predictions?question=" + id;

/** One question at a time, untimed. Checking marks the answer; the worked solution is a deliberate reveal. */
export default function PredictionPractice({ scope, question, ids }: { scope: string; question: PredictionQuestion; ids: string[] }) {
  const router = useRouter();
  const inputId = useId();
  const navId = useId();
  const navTrigger = useRef<HTMLButtonElement>(null);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<{ answer: string; correct: boolean } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [crossOut, setCrossOut] = useState(false);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [navOpen, setNavOpen] = useState(false);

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
  function check() { if (answer.trim()) setChecked({ answer, correct: gradeBankAnswer(question, answer) }); }
  function closeNavigator(returnFocus: boolean) { setNavOpen(false); if (returnFocus) navTrigger.current?.focus(); }

  const art = predictionArt(question.topic);
  return <ExamFrame heading={`Question ${position} of ${ids.length}`} title="December predictions" calculatorKey={"prediction:" + scope + ":" + question.id}
    exit={<Link className={bank.exitButton} href="/predictions" prefetch={false} aria-label="Back to December predictions"><ArrowLeft size={19} /></Link>}
    onEscape={() => router.push("/predictions")} glow={solved ? checked?.answer : undefined} center={null}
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
        <button type="button" className={bank.quietButton} data-help="solution" aria-expanded={showWork} disabled={solved} onClick={() => setRevealed(value => !value)}>
          <SolutionIcon size={21} /><span>{showWork ? "Hide solution" : "Solution"}</span></button>
      </div>
      <div className={bank.footerActions}>
        <button type="button" className={bank.primary} disabled={!answer.trim() || solved} onClick={check}>{solved ? <><Check size={17} /><span>Checked</span></> : "Check answer"}</button>
        <Link className={bank.nextButton} href={nextId ? href(nextId) : "/predictions"} prefetch={false}>{nextId ? "Next" : "Finish"}<ArrowRight size={17} /></Link>
      </div>
      {navOpen && <QuestionNavigator id={navId} title="All practice questions" triggerRef={navTrigger} onClose={closeNavigator}
        items={ids.map((id, index) => ({ id, label: `Question ${index + 1}${id === question.id ? ", current" : ""}`, current: id === question.id }))}
        onPick={index => { closeNavigator(false); if (ids[index] !== question.id) router.push(href(ids[index])); }} />}
    </>}>
    <article className={bank.question}>
      <div className={bank.questionTop}>
        <span className={bank.questionNumber}>{position}</span>
        <span className={styles.topic} data-tone={art.tone}><i aria-hidden="true" />{question.topic}</span>
        <span className={bank.difficulty}><DifficultyMeter difficulty={question.difficulty} /></span>
        {question.choices && <CrossOutToggle pressed={crossOut} onToggle={() => setCrossOut(value => !value)} />}
      </div>
      <h2 className={bank.srOnly}>{question.title}</h2>
      <p className={bank.prompt}><MathText>{question.prompt}</MathText></p>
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
        {showWork && <WorkedSolution question={question} result={solved ? "correct" : "solution"} />}
      </div>
    </article>
  </ExamFrame>;
}
