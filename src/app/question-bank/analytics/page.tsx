import { getCurrentUser } from "@/lib/auth";
import { StudyFrame } from "@/components/cloud/StudyFrame";
import { BANK_QUESTIONS } from "@/content/question-bank";
import Analytics from "./question-bank-analytics";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice analytics | SolvePlot", robots: { index: false, follow: false } };

export default async function Page() {
  const user = await getCurrentUser();
  const catalog = BANK_QUESTIONS.map(({ id, title, skillId, difficulty }) => ({ id, title, skillId, difficulty }));
  return <StudyFrame page="question-bank" authenticated={Boolean(user)}><Analytics key={user?.id ?? "guest"} catalog={catalog} scope={user ? `user:${user.id}` : "guest"} /></StudyFrame>;
}
