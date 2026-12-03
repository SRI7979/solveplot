import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "@/content/december-predictions";
import { buildPredictionCatalog } from "@/lib/prediction-catalog";
import { daysUntilTestDay, isPredictionForm } from "@/lib/predictions";
import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import HistoryShell from "../history/history-shell";
import PredictionCatalog from "./prediction-catalog";
import PredictionPractice from "./prediction-practice";
import PredictionTest from "./prediction-test";

export const dynamic = "force-dynamic";
export const metadata = { title: "December SAT Math predictions | SolvePlot", robots: PRIVATE_ROBOTS };

export default async function PredictionsPage({ searchParams }: {
  searchParams: Promise<{ test?: string | string[]; question?: string | string[] }>;
}) {
  const { test, question } = await searchParams;
  const form = isPredictionForm(test) ? test : undefined;
  const id = typeof question === "string" && /^dec-\d{2}$/.test(question) ? question : undefined;
  const target = form ? "/predictions?test=" + form : id ? "/predictions?question=" + id : "/predictions";
  const user = await requireUser(target);
  const item = id && DECEMBER_QUESTIONS.find(q => q.id === id);
  if ((test && !form) || (question && !item) || (test && question)) notFound();
  let content;
  if (form) {
    content = <PredictionTest key={user.id + form} scope={user.id} form={form} questions={DECEMBER_FORMS[form]} />;
  } else if (item) {
    content = <PredictionPractice key={user.id + item.id} scope={user.id} question={item} ids={DECEMBER_QUESTIONS.map(q => q.id)} />;
  } else {
    const { tiles, modules } = buildPredictionCatalog(DECEMBER_FORMS);
    content = <PredictionCatalog scope={user.id} tiles={tiles} modules={modules} daysLeft={daysUntilTestDay(new Date())} />;
  }
  return <HistoryShell active="predictions" email={user.email} name={user.name} avatarUrl={user.avatarUrl}>{content}</HistoryShell>;
}
