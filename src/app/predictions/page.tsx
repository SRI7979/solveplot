import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "@/content/december-predictions";
import { isPredictionForm } from "@/lib/predictions";
import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import HistoryShell from "../history/history-shell";
import PredictionCatalog from "./prediction-catalog";
import { PredictionPractice, PredictionTest } from "./prediction-player";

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
    content = <PredictionPractice key={user.id + item.id} scope={user.id} question={item} nextId={DECEMBER_QUESTIONS[DECEMBER_QUESTIONS.indexOf(item) + 1]?.id} />;
  } else {
    const catalog = DECEMBER_QUESTIONS.map(({ id, title, topic, difficulty }) => ({ id, title, topic, difficulty }));
    content = <PredictionCatalog questions={catalog} counts={{ mixed: DECEMBER_FORMS.mixed.length, advanced: DECEMBER_FORMS.advanced.length }} />;
  }
  return <HistoryShell active="predictions" email={user.email} name={user.name} avatarUrl={user.avatarUrl}>{content}</HistoryShell>;
}
