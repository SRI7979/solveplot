import { notFound } from "next/navigation";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "@/content/december-predictions";
import { buildPredictionCatalog } from "@/lib/prediction-catalog";
import { isPredictionForm, isPredictionSection, PREDICTION_FORM_ORDER, PREDICTION_FORMS, PREDICTION_SECTIONS } from "@/lib/predictions";
import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import HistoryShell from "../history/history-shell";
import shell from "../predictions/prediction-shell.module.css";
import {TestSync} from "../predictions/test-sync";
import PracticeTestCatalog from "../predictions/prediction-catalog";
import PredictionPractice from "../predictions/prediction-practice";
import PredictionTest, { PredictionSection } from "../predictions/prediction-test";

export const dynamic = "force-dynamic";
export const metadata = { title: "SAT Math practice tests | SolvePlot", robots: PRIVATE_ROBOTS };

type Param = string | string[] | undefined;

export default async function PracticeTestsPage({ searchParams }: {
  searchParams: Promise<{ test?: Param; section?: Param; question?: Param }>;
}) {
  const { test, section, question } = await searchParams;
  if (test === undefined && section === undefined && question === undefined) {
    // Guests can browse test descriptions. Attempts and reviews require sign-in below.
    const user = await getCurrentUser();
    const { modules, sections } = buildPredictionCatalog(DECEMBER_FORMS);
    const parts = modules.filter(module => module.section !== null)
      .map(({ form, part, title, ids }) => ({ form, part, title, ids: user ? ids : [] }));
    return <HistoryShell fullWidth active="practice-tests" authenticated={Boolean(user)} email={user?.email} name={user?.name} avatarUrl={user?.avatarUrl}>
      <TestSync user={user?.id} catalog><PracticeTestCatalog scope={user?.id} modules={parts} sections={sections} /></TestSync>
    </HistoryShell>;
  }
  const form = isPredictionForm(test) ? test : undefined;
  const sectionId = isPredictionSection(section) ? section : undefined;
  const id = typeof question === "string" && /^dec-\d{2,3}$/.test(question) ? question : undefined;
  const target = form ? "/practice-tests?test=" + form : sectionId ? "/practice-tests?section=" + sectionId : id ? "/practice-tests?question=" + id : "/practice-tests";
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
    notFound();
  }
  return <HistoryShell active="practice-tests" email={user.email} name={user.name} avatarUrl={user.avatarUrl}>
    <div className={shell.content}><TestSync user={user.id}>{content}</TestSync></div>
  </HistoryShell>;
}
