import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { dateKey } from "@/lib/study-plan";
import Vocabulary from "./vocab";

export const dynamic = "force-dynamic";
export const metadata = { title: "Vocab | SolvePlot", robots: { index: false, follow: false } };

export default async function Page() {
  const user = await getCurrentUser();
  const scope = user ? `user:${user.id}` : "guest";
  return (
    <HistoryShell
      fullWidth
      active="vocab"
      authenticated={Boolean(user)}
      email={user?.email}
      name={user?.name}
      avatarUrl={user?.avatarUrl}
    >
      <Vocabulary key={scope} scope={scope} today={dateKey(new Date())} />
    </HistoryShell>
  );
}
