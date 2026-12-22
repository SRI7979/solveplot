import { notFound } from "next/navigation";
import { getLessonContent } from "@learn/lib/lesson-content";
import { LESSONS, type Lesson } from "@learn/lib/learn-catalog";
import { getLessonJourney } from "@learn/lib/lesson-journeys";
import LessonReader from "./lesson-reader";
import IntroLesson from "./intro-lesson";

export default function LessonPage({ lesson, progressScope }: { lesson: Lesson; progressScope: string }) {
  const content = getLessonContent(lesson.slug);
  const journey = getLessonJourney(lesson.slug);
  if (!content || !journey) notFound();
  if (lesson.slug === "introduction-to-desmos") return <IntroLesson journey={journey} progressScope={progressScope} />;
  const nextTopics = lesson.slug === "circles" ? ["geometry", "graphing-equations"] : content.related;
  const related = nextTopics.flatMap((slug) => LESSONS.filter((item) => item.slug === slug));
  return <LessonReader key={lesson.slug} lesson={lesson} content={content} journey={journey} related={related} progressScope={progressScope} />;
}
