import { notFound } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { finalItems } from "@/content/learn-finals";
import CourseTest from "../course-test";

export const dynamic = "force-dynamic";
export const metadata = { title: "Course final | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  if (track !== "sat" && track !== "desmos" && track !== "english") notFound();
  const user = await getCurrentUser();
  const scope = user ? "user:" + user.id : "guest";
  return (
    <HistoryShell
      active="learn"
      fullWidth
      authenticated={!!user}
      email={user?.email}
      name={user?.name}
      avatarUrl={user?.avatarUrl}
    >
      <CourseTest key={scope + track} scope={scope} track={track} questions={finalItems(track)} />
    </HistoryShell>
  );
}
