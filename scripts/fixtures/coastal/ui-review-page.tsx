// Temporary browser-review route; installed only by coastal-review-routes.mjs.
import { notFound } from "next/navigation";
import SolverWorkspace from "@/app/solve/solver-workspace";
import AccountNav from "@/components/account-nav";
import HistoryShell from "@/app/history/history-shell";
import SettingsContent from "@/app/settings/settings-content";
import SavedTricks from "@/app/tricks/saved-tricks";
import { INTERSECTION_EXAMPLE } from "@/lib/product-example";
import ProblemList from "@/app/history/problem-list";
export default async function Page({ searchParams }: { searchParams: Promise<{ screen?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { screen } = await searchParams;
  const user = { email: "jordan@example.com", name: "Jordan Lee" };
  if (screen === "settings") return <HistoryShell {...user} active="settings"><SettingsContent {...user} /></HistoryShell>;
  if (screen === "history") return <HistoryShell {...user}><h1>Your problems</h1><ProblemList problems={[
    { id: "fixture", question: INTERSECTION_EXAMPLE.question, answer: "7", method: "desmos", status: "solved", trick: "Graph both equations", created_at: "2026-10-14T12:00:00.000Z" },
    { id: "fraction", question: "3x² - 16x + 2 = 0\nOne solution is (a + sqrt(b))/6, where a and b are integers.\nWhat is the value of a+b?", answer: "248", method: "desmos", status: "solved", trick: "Match both roots", created_at: "2026-10-13T12:00:00.000Z" }
  ]} /></HistoryShell>;
  if (screen === "tricks") return <HistoryShell {...user} active="tricks"><h1>Saved tricks</h1><SavedTricks initial={[{ id: "fixture", techniqueName: "Graph both equations", structure: INTERSECTION_EXAMPLE.structure, question: INTERSECTION_EXAMPLE.question, answer: "7", selection: null, problemId: "fixture", expressions: INTERSECTION_EXAMPLE.expressions }]} /></HistoryShell>;
  return <SolverWorkspace accountNav={<AccountNav {...user} active="solve" />} />;
}
