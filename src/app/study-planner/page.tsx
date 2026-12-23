import { BANK_PREVIEW_ID, BANK_QUESTIONS } from "@/content/question-bank";
import { BANK_SKILLS } from "@/lib/question-bank-skills";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { dateKey } from "@/lib/study-plan";
import StudyPlanner from "./study-planner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Study planner | SolvePlot", robots: { index: false, follow: false } };

export default async function Page() {
  const user = await getCurrentUser();
  const scope = user ? `user:${user.id}` : "guest";
  return (
    <HistoryShell
      fullWidth
      active="study-planner"
      authenticated={Boolean(user)}
      email={user?.email}
      name={user?.name}
      avatarUrl={user?.avatarUrl}
    >
      <StudyPlanner
        math={BANK_QUESTIONS.filter((q) => user || q.id === BANK_PREVIEW_ID).map((q) => ({
          id: q.id,
          skill: BANK_SKILLS.find((s) => s.id === q.skillId)!.title,
          subject: "Math",
        }))}
        key={scope}
        scope={scope}
        initialDay={dateKey(new Date())}
      />
    </HistoryShell>
  );
}
