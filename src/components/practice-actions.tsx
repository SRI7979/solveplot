"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Repeat2 } from "lucide-react";
import { LearnIcon } from "@/components/product-icons";
import { getLessonForTechnique, getLessonHref } from "@/lib/learn-catalog";
import { trickPracticeHref } from "@/lib/trick-practice";
import { TECHNIQUES } from "@/lib/technique-vocabulary";
import type { PracticeSource } from "@/lib/practice-types";
import { useGuestAuth } from "./guest-auth-provider";
import styles from "./practice-workspace.module.css";

const PracticeWorkspace = dynamic(() => import("./practice-workspace"));

/** Shared by the current solution and a solution reopened from history. */
export default function PracticeActions({ source, techniqueName, compact = false }: {
  source: PracticeSource;
  techniqueName: string | null;
  compact?: boolean;
}) {
  const { requireSignIn } = useGuestAuth();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const technique = TECHNIQUES.find((item) => item.name === techniqueName);
  const lesson = source.kind === "lesson" ? null : getLessonForTechnique(technique?.id);
  const sourceKey = source.kind === "solve" ? `${source.cacheKey}:${source.methodId}` : source.kind === "history" ? source.problemId : source.kind === "lesson" ? `lesson:${source.slug}` : `bank:${source.questionId}`;

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  if (source.kind === "bank") return null;

  return (
    <div className={`${styles.actions} ${compact ? styles.compactActions : ""}`} data-tutor-ignore>
      {!compact && technique ? (
        <Link prefetch={false} href={trickPracticeHref(technique.id)} className="secondaryButton">
          <Repeat2 size={17} /> Practice this trick <ArrowRight size={16} />
        </Link>
      ) : (
        <button ref={trigger} type="button" className="secondaryButton" onClick={() => {
          if (!requireSignIn("practice")) setOpen(true);
        }} aria-haspopup="dialog">Practice problem</button>
      )}
      {lesson && <Link prefetch={false} href={getLessonHref(lesson)} className={styles.lessonLink}>
        <LearnIcon size={16} />
        <span>Learn {lesson.title}<small>Example and interactive lesson</small></span>
      </Link>}
      {open && <PracticeWorkspace key={sourceKey} source={source} onClose={close} />}
    </div>
  );
}
