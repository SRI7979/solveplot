import Link from "next/link";
import { ArrowRight, Repeat2 } from "lucide-react";
import { LESSONS } from "@learn/lib/learn-catalog";
import { checkpointHref, getLearningUnits } from "@learn/lib/learning-path";

/** The local mock uses an authored checkpoint instead of calling the practice API. */
export default function PreviewPracticeActions({ slug }: { slug: string }) {
  const lesson = LESSONS.find((item) => item.slug === slug);
  const unit = lesson && getLearningUnits(lesson.path).find((item) => item.lessons.some((entry) => entry.slug === slug));
  if (!unit) return null;
  return <Link href={checkpointHref(unit.id)} className="secondaryButton"><Repeat2 size={17} />Practice this trick<ArrowRight size={16} /></Link>;
}
