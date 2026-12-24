"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PlanBadge } from "@/components/plan-badge";
import { StudyBuddy } from "@/components/study/study-buddy";
import { useStudyData } from "@/components/study/use-study-data";
import { finalKey, finalTracks, finalLength, type FinalTrack, type FinalRecord } from "./finals";
import s from "../learn.module.css";
import f from "./final.module.css";

export default function FinalCard({ track, scope }: { track: FinalTrack; scope: string }) {
  const [result] = useStudyData<FinalRecord>(scope, finalKey(track), {});
  return (
    <Link href={"/learn/final/" + track} prefetch={false} className={s.continueCard + " " + f.card}>
      <StudyBuddy className={f.buddy} pose="learn" />
      <div className={s.continueCopy}>
        <span className={s.continueLabel + " " + f.label}>
          Cumulative test <PlanBadge feature="finals" />
        </span>
        <h3>{finalTracks[track]} final</h3>
        <p>
          {finalLength} questions · Untimed ·{" "}
          {result.best === undefined
            ? "Review every answer after the test"
            : "Best score " + result.best + " / " + finalLength}
        </p>
      </div>
      <span className={s.continueAction}>
        {result.last ? "View results" : "View test"}
        <ArrowRight size={18} />
      </span>
    </Link>
  );
}
