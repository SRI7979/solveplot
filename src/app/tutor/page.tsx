import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import StudyTutor from "./tutor";

export const dynamic = "force-dynamic";
export const metadata = { title: "SolvePlot Tutor | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ english?: string }> }) {
  const user = await getCurrentUser();
  const { english } = await searchParams;
  return (
    <HistoryShell
      fullWidth
      active="tutor"
      authenticated={Boolean(user)}
      email={user?.email}
      name={user?.name}
      avatarUrl={user?.avatarUrl}
    >
      <StudyTutor
        key={(user?.id ?? "guest") + english}
        scope={user ? "user:" + user.id : "guest"}
        english={english}
        signedIn={Boolean(user)}
      />
    </HistoryShell>
  );
}
