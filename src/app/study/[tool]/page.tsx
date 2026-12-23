import { notFound, redirect } from "next/navigation";
import HistoryShell from "@/app/history/history-shell";
import { getCurrentUser } from "@/lib/auth";
import { BANK_QUESTIONS, BANK_PREVIEW_ID } from "@/content/question-bank";
import { tools, mathItem, type Tool } from "@/lib/study-tools";
import StudyWorkspace from "@/components/study/study-workspace";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ tool: string }>; searchParams: Promise<{ question?: string }> };
function isTool(key: string): key is Tool {
  return Object.hasOwn(tools, key);
}
export async function generateMetadata({ params }: Props) {
  const { tool } = await params;
  return {
    title: isTool(tool) ? tools[tool][0] + " | SolvePlot" : "SolvePlot",
    robots: { index: false, follow: false },
  };
}
export default async function StudyPage({ params, searchParams }: Props) {
  const [{ tool }, query, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  if (tool === "classes") redirect("/study/sheets");
  if (tool === "coach") redirect("/study/analysis");
  if (!isTool(tool)) notFound();
  const active =
    tool === "cards"
      ? "vocab"
      : tool === "sets"
        ? "question-bank"
        : tool === "adaptive"
          ? "practice-tests"
          : tool;
  const scope = user ? "user:" + user.id : "guest";
  const math =
    tool === "sheets" || tool === "cards"
      ? []
      : BANK_QUESTIONS.filter((q) => user || q.id === BANK_PREVIEW_ID).map(mathItem);
  const question = typeof query.question === "string" ? query.question : undefined;
  return (
    <HistoryShell
      fullWidth
      active={active}
      authenticated={Boolean(user)}
      email={user?.email}
      name={user?.name}
      avatarUrl={user?.avatarUrl}
    >
      <StudyWorkspace
        key={[scope, tool, question].join("/")}
        scope={scope}
        tool={tool}
        math={math}
        initialDay={new Date().toISOString().slice(0, 10)}
        startId={question}
      />
    </HistoryShell>
  );
}
