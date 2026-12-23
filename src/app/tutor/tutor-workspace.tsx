import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import StudyTutor from "./tutor";

export default async function TutorWorkspace({ english, prompt }: { english?: string; prompt?: string }) {
  const user = await getCurrentUser();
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
        key={(user?.id ?? "guest") + english + prompt}
        prompt={typeof prompt === "string" ? prompt.slice(0, 2000) : ""}
        scope={user ? "user:" + user.id : "guest"}
        english={english}
        signedIn={Boolean(user)}
      />
    </HistoryShell>
  );
}
