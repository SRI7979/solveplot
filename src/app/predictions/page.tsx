import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "@/content/december-predictions";
import { buildPredictionCatalog } from "@/lib/prediction-catalog";
import { daysUntilTestDay, isPredictionForm, isPredictionSection, PREDICTION_FORM_ORDER, PREDICTION_FORMS, PREDICTION_SECTIONS } from "@/lib/predictions";
import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import HistoryShell from "../history/history-shell";
import shell from "./prediction-shell.module.css";
import PredictionCatalog from "./prediction-catalog";
import PredictionPractice from "./prediction-practice";
import PredictionTest, { PredictionSection } from "./prediction-test";

export const dynamic = "force-dynamic";
export const metadata = { title: "December SAT Math predictions | SolvePlot", robots: PRIVATE_ROBOTS };

type Param = string | string[] | undefined;

export default async function PredictionsPage({ searchParams }: {
  searchParams: Promise<{ test?: Param; section?: Param; question?: Param }>;
}) {
  const { test, section, question } = await searchParams;
  const form = isPredictionForm(test) ? test : undefined;
  const sectionId = isPredictionSection(section) ? section : undefined;
  const id = typeof question === "string" && /^dec-\d{2,3}$/.test(question) ? question : undefined;
  const target = form ? "/predictions?test=" + form : sectionId ? "/predictions?section=" + sectionId : id ? "/predictions?question=" + id : "/predictions";
  const user = await requireUser(target);
  const item = id && DECEMBER_QUESTIONS.find(q => q.id === id);
  const given = [test, section, question].filter(value => value !== undefined).length;
  if ((test !== undefined && !form) || (section !== undefined && !sectionId) || (question !== undefined && !item) || given > 1) notFound();
  let content;
  if (form) {
    content = <PredictionTest key={user.id + form} scope={user.id} form={form} questions={DECEMBER_FORMS[form]} />;
  } else if (sectionId) {
    const [first, second] = PREDICTION_SECTIONS[sectionId].modules;
    content = <PredictionSection key={user.id + "section" + sectionId} scope={user.id} id={sectionId}
      modules={[{ form: first, questions: DECEMBER_FORMS[first] }, { form: second, questions: DECEMBER_FORMS[second] }]} />;
  } else if (item) {
    const home = PREDICTION_FORM_ORDER.find(name => DECEMBER_FORMS[name].some(q => q.id === item.id))!;
    content = <PredictionPractice key={user.id + item.id} scope={user.id} question={item} ids={DECEMBER_FORMS[home].map(q => q.id)} moduleTitle={PREDICTION_FORMS[home].title} />;
  } else {
    const { tiles, modules, sections } = buildPredictionCatalog(DECEMBER_FORMS);
    content = <PredictionCatalog scope={user.id} tiles={tiles} modules={modules} sections={sections} daysLeft={daysUntilTestDay(new Date())} />;
  }
  return <HistoryShell active="predictions" email={user.email} name={user.name} avatarUrl={user.avatarUrl}>
    <div className={shell.content}>{content}</div>
  </HistoryShell>;
}
