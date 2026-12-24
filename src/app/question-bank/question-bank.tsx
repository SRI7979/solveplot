"use client";

import { followStudy } from "@/lib/study-sync";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useGuestAuth } from "@/components/guest-auth-provider";
import {
  useQuestionBankProgress,
  resumeOrStartBankAttempt,
  saveBankResume,
} from "@/components/use-question-bank-progress";
import type { BankQuestionSummary, BankSkill, QuestionBankQuestion } from "@/lib/question-bank-types";
import { saveBankSession, type BankPracticeSession } from "@/lib/question-bank-session";
import { linkedBankFilters, filterBankCatalog } from "@/lib/question-bank-filters";
import BankPracticeLoading from "./bank-practice-loading";
import { bankStatuses } from "./bank-status";

import TopicBrowser, { useBrowserSettings } from "./topic-browser";

const loadExercise = () => import("./bank-exercise");
const BankExercise = lazy(loadExercise);
// Start fetching the player on intent, leaving catalog-only visits lightweight.
function warmPractice() {
  void loadExercise().catch(() => {
    /* The player can retry the import on click. */
  });
}
export type BankProps = {
  questions: QuestionBankQuestion[];
  catalog: BankQuestionSummary[];
  skills: BankSkill[];
  scope: string;
  reviewOnly?: boolean;
  initialSkillId?: string;
  linkedQuestionId?: string;
};
type Session = BankPracticeSession;

export default function QuestionBank({
  questions,
  catalog,
  skills,
  scope,
  reviewOnly = false,
  initialSkillId,
  linkedQuestionId,
}: BankProps) {
  const { requireSignIn, isGuest } = useGuestAuth();
  const router = useRouter();
  const { progress } = useQuestionBankProgress(scope);
  useEffect(() => followStudy(scope), [scope]);
  const catalogIds = useMemo(() => catalog.map((q) => q.id), [catalog]);
  const settings = useBrowserSettings(linkedBankFilters(skills, initialSkillId, reviewOnly));
  const [session, setSession] = useState<Session | null>(null);
  const statuses = bankStatuses(progress);
  const skillTitle = (id: string) => skills.find((s) => s.id === id)?.title ?? "";
  const available = filterBankCatalog(catalog, skills, progress, { ...settings.filters, selectedSkills: [] });

  function open(
    ids: string[],
    index = 0,
    attempts: Record<string, string> = {},
    resumeId?: string,
    stopwatchEnabled = session?.stopwatchEnabled ?? false,
  ) {
    const id = ids[index];
    if (!id) return;
    if (!questions.some((q) => q.id === id)) {
      requireSignIn("bank", "/question-bank?subject=math");
      return;
    }
    // Keep an in-progress answer and timer when returning after closing or reloading practice.
    const existingId = resumeId ?? attempts[id];
    const attemptId =
      existingId && progress.attempts[existingId]?.questionId === id
        ? existingId
        : resumeOrStartBankAttempt(scope, id);
    saveBankResume(scope, { questionId: id, attemptId });
    const next = { ids, index, attempts: { ...attempts, [id]: attemptId }, stopwatchEnabled };
    saveBankSession(scope, next, catalogIds);
    setSession(next);
  }
  const openedLink = useRef<string | null>(null);
  const enterLinkedQuestion = useEffectEvent((id: string) => open([id]));
  useEffect(() => {
    if (linkedQuestionId && openedLink.current !== linkedQuestionId) {
      openedLink.current = linkedQuestionId;
      enterLinkedQuestion(linkedQuestionId);
    }
  }, [linkedQuestionId]);

  function exitPractice() {
    if (linkedQuestionId) router.replace("/question-bank?subject=math", { scroll: false });
    else setSession(null);
  }
  if (linkedQuestionId && !session) return <BankPracticeLoading onExit={exitPractice} />;

  const question = session ? questions.find((q) => q.id === session.ids[session.index]) : null;
  if (session && question)
    return (
      <Suspense fallback={<BankPracticeLoading onExit={exitPractice} />}>
        <BankExercise
          key={`${scope}:${session.attempts[question.id]}`}
          question={question}
          skillTitle={skillTitle(question.skillId)}
          scope={scope}
          attemptId={session.attempts[question.id]}
          position={session.index + 1}
          total={session.ids.length}
          items={session.ids.map((id) => ({
            id,
            locked: !questions.some((q) => q.id === id),
            attemptId: session.attempts[id],
          }))}
          stopwatchEnabled={session.stopwatchEnabled}
          onStopwatchEnabledChange={(enabled) => {
            const next = { ...session, stopwatchEnabled: enabled };
            saveBankSession(scope, next, catalogIds);
            setSession(next);
          }}
          onJump={(index) => open(session.ids, index, session.attempts)}
          onExit={exitPractice}
          onBack={session.index > 0 ? () => open(session.ids, session.index - 1, session.attempts) : undefined}
          onNext={
            session.index + 1 < session.ids.length
              ? () => open(session.ids, session.index + 1, session.attempts)
              : undefined
          }
        />
      </Suspense>
    );
  return (
    <TopicBrowser
      subject="Math"
      settings={settings}
      skills={skills}
      rows={available.map((q) => ({
        ...q,
        status: statuses.get(q.id),
        review: progress.annotations[q.id]?.review,
        locked: isGuest && !questions.some((item) => item.id === q.id),
      }))}
      warm={warmPractice}
      onPractice={open}
    />
  );
}
