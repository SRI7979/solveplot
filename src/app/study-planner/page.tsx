import { studyPool } from "@/lib/study-pools";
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
        skills={studyPool("analysis", Boolean(user)).map(({ id, skill, subject }) => ({ id, skill, subject }))}
        key={scope}
        scope={scope}
        initialDay={dateKey(new Date())}
      />
    </HistoryShell>
  );
}
