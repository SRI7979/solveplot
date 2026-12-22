import { getCurrentUser } from "@/lib/auth";
import HistoryShell from "@/app/history/history-shell";
import QuestionBank from "./question-bank";
import { BANK_QUESTIONS, BANK_SKILLS, BANK_PREVIEW_ID } from "@/content/question-bank";

export const dynamic = "force-dynamic";
export const metadata = { title: "Question bank | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ review?: string; skill?: string | string[] }> }) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const reviewOnly = params.review === "1";
  const initialSkillId = BANK_SKILLS.find(skill => skill.id === params.skill)?.id;
  // Protected stems, answer keys and solutions never enter a guest's RSC payload.
  const questions = user ? BANK_QUESTIONS : BANK_QUESTIONS.filter(q => q.id === BANK_PREVIEW_ID);
  const catalog = BANK_QUESTIONS.map(({ id, title, skillId, difficulty }) => ({ id, title, skillId, difficulty }));
  return <HistoryShell active="question-bank" authenticated={Boolean(user)} email={user?.email} name={user?.name} avatarUrl={user?.avatarUrl}><QuestionBank key={`${user?.id ?? "guest"}:${reviewOnly}:${initialSkillId ?? "all"}`} questions={questions} catalog={catalog} skills={BANK_SKILLS} scope={user ? `user:${user.id}` : "guest"} reviewOnly={reviewOnly} initialSkillId={initialSkillId} /></HistoryShell>;
}
