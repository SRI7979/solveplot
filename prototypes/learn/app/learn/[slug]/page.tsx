import { notFound } from "next/navigation";
import { getLesson, LESSONS } from "@learn/lib/learn-catalog";
import LessonPage from "@learn/learn/lesson-page";

export function generateStaticParams() { return LESSONS.map(({ slug }) => ({ slug })); }

export default async function Lesson({ params }: { params: Promise<{ slug: string }> }) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  return <LessonPage lesson={lesson} progressScope="preview" />;
}
