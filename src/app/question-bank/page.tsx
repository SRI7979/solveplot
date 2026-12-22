import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import HistoryShell from "@/app/history/history-shell";
import Subjects from "./subjects";
import EnglishBank from "./english-bank";
import QuestionBank from "./question-bank";
import { BANK_QUESTIONS, BANK_SKILLS, BANK_PREVIEW_ID } from "@/content/question-bank";

export const dynamic = "force-dynamic";
export const metadata = { title: "Question bank | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ subject?: string; status?: string; english?: string; question?: string; review?: string; skill?: string | string[] }> }) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const linkedQuestion = BANK_QUESTIONS.find(q => q.id === params.question);
  if (linkedQuestion && !user && linkedQuestion.id !== BANK_PREVIEW_ID) {
    redirect(`/login?next=${encodeURIComponent("/question-bank?question=" + linkedQuestion.id)}`);
  }
  const reviewOnly = params.review === "1";
  const initialSkillId = BANK_SKILLS.find(skill => skill.id === params.skill)?.id;
  const scope = user ? `user:${user.id}` : "guest";
  if (!linkedQuestion && !reviewOnly && !initialSkillId && params.subject !== "math") {
    return <HistoryShell fullWidth active="question-bank" authenticated={Boolean(user)} email={user?.email} name={user?.name} avatarUrl={user?.avatarUrl}>
      {params.subject === "english" ? <EnglishBank key={scope} scope={scope} initialId={params.english} incorrect={params.status === "incorrect"} />
        : <Subjects key={scope} scope={scope} mathCount={BANK_QUESTIONS.length} />}
    </HistoryShell>;
  }
  // Protected stems, answer keys and solutions never enter a guest's RSC payload.
  const questions = user ? BANK_QUESTIONS : BANK_QUESTIONS.filter(q => q.id === BANK_PREVIEW_ID);
  const catalog = BANK_QUESTIONS.map(({ id, title, skillId, difficulty }) => ({ id, title, skillId, difficulty }));
  return <HistoryShell fullWidth active="question-bank" authenticated={Boolean(user)} email={user?.email} name={user?.name} avatarUrl={user?.avatarUrl}><QuestionBank key={`${user?.id ?? "guest"}:${reviewOnly}:${initialSkillId ?? "all"}:${linkedQuestion?.id ?? "catalog"}`} questions={questions} catalog={catalog} skills={BANK_SKILLS} scope={scope} reviewOnly={reviewOnly} linkedQuestionId={linkedQuestion?.id} initialSkillId={initialSkillId} /></HistoryShell>;
}
