"use client";
import { useState } from "react";
import { domains, englishQuestions, type EnglishQuestion, type ReadingProgress } from "@/content/english";
import { useStudyData } from "@/components/study/use-study-data";
import { defaultBankFilters } from "@/lib/question-bank-filters";
import TopicBrowser, { useBrowserSettings } from "./topic-browser";
import EnglishPractice from "./english-practice";

const skills = domains.flatMap((domain) =>
  Array.from(new Set(englishQuestions.filter((q) => q.domain === domain).map((q) => q.skill)), (title) => ({
    id: title,
    title,
    domain,
  })),
);
type Session = { questions: EnglishQuestion[]; index: number };
export default function EnglishBank({
  scope,
  initialId,
  incorrect,
}: {
  scope: string;
  incorrect: boolean;
  initialId?: string;
}) {
  const [progress, save] = useStudyData<ReadingProgress>(scope, "reading", {});
  const settings = useBrowserSettings({
    ...defaultBankFilters(),
    completion: incorrect ? "Previously incorrect" : "All questions",
  });
  const { difficulties, completion, search } = settings.filters;
  const [session, setSession] = useState<Session | null>(() => {
    const index = englishQuestions.findIndex((q) => q.id === initialId);
    return index < 0 ? null : { questions: englishQuestions, index };
  });
  const rows = englishQuestions.filter((q) => {
    const entry = progress[q.id];
    const checked = entry?.checked;
    if (difficulties.length && !difficulties.includes(q.difficulty)) return false;
    if (completion === "Bookmarked" && !entry?.review) return false;
    if (completion === "Previously answered" && checked === undefined) return false;
    if (completion === "Unanswered" && checked !== undefined) return false;
    if (
      completion === "Previously incorrect" &&
      !entry?.missed &&
      (checked === undefined || checked === q.correct)
    )
      return false;
    return [q.title, q.skill, q.domain, q.passage, q.prompt]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });
  function openQuestion(questions: EnglishQuestion[], index: number) {
    setSession({ questions, index });
    const url = new URL(window.location.href);
    url.searchParams.set("english", questions[index].id);
    window.history.replaceState(null, "", url);
  }
  const active = session?.questions[session.index];
  function exit() {
    setSession(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("english");
    window.history.replaceState(null, "", url);
  }
  return (
    <div>
      <TopicBrowser
        subject="Reading & Writing"
        settings={settings}
        skills={skills}
        rows={rows.map((q) => ({
          id: q.id,
          title: q.title,
          skillId: q.skill,
          difficulty: q.difficulty,
          review: progress[q.id]?.review,
          status:
            progress[q.id]?.checked === undefined
              ? undefined
              : progress[q.id].checked === q.correct
                ? "correct"
                : "incorrect",
        }))}
        onPractice={(ids, index) =>
          openQuestion(
            ids.map((id) => englishQuestions.find((q) => q.id === id)!),
            index,
          )
        }
      />
      {active && session && (
        <EnglishPractice
          scope={scope}
          questions={session.questions}
          index={session.index}
          progress={progress}
          patch={(data) => save((old) => ({ ...old, [active.id]: { ...old[active.id], ...data } }))}
          onJump={(index) => openQuestion(session.questions, index)}
          onExit={exit}
        />
      )}
    </div>
  );
}
