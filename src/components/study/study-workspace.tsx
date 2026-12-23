"use client";
import Link from "next/link";
import {
  Zap,
  Swords,
  SlidersHorizontal,
  Milestone,
  NotebookText,
  Layers,
  ChartNoAxesColumn,
  Bookmark,
  ChevronRight,
} from "lucide-react";
import w from "./study-workspace.module.css";
import { readingItems, tools, variants, type Tool, type Item, type Result } from "@/lib/study-tools";
import { useStudyData, useStudyDay } from "./use-study-data";
import { usePracticeLog } from "./use-practice-log";
import { useMemo } from "react";
import { studyMath } from "@/content/study-math";
import PracticeTools from "./practice-tools";
import LibraryTools from "./library-tools";
import ReviewTools from "./review-tools";
import s from "./study.module.css";
const icons = {
  rush: Zap,
  challenge: Swords,
  sets: SlidersHorizontal,
  adaptive: Milestone,
  sheets: NotebookText,
  cards: Layers,
  analysis: ChartNoAxesColumn,
  mistakes: Bookmark,
};
const related: Record<Tool, [Tool, Tool]> = {
  rush: ["sets", "analysis"],
  challenge: ["sets", "rush"],
  sets: ["challenge", "adaptive"],
  adaptive: ["analysis", "sets"],
  sheets: ["cards", "sets"],
  cards: ["sheets", "mistakes"],
  analysis: ["mistakes", "adaptive"],
  mistakes: ["sets", "analysis"],
};
type Props = { scope: string; tool: Tool; math: Item[]; initialDay: string; startId?: string };
export default function StudyWorkspace(props: Props) {
  const { tool } = props;
  const Icon = icons[tool];
  return (
    <div data-tool={tool} className={s.page + " " + w.workspace}>
      <header className={w.heading}>
        <h1>
          <Icon aria-hidden size={27} strokeWidth={2.2} />
          {tools[tool][0]}
        </h1>
        <nav aria-label="Related tools">
          {related[tool].map((key) => (
            <Link key={key} href={"/study/" + key}>
              {tools[key][0]}
              <ChevronRight size={14} aria-hidden />
            </Link>
          ))}
        </nav>
      </header>
      {tool === "sheets" || tool === "cards" ? (
        <LibraryTools scope={props.scope} tool={tool} />
      ) : (
        <PracticeWorkspace {...props} />
      )}
    </div>
  );
}
function PracticeWorkspace({ scope, tool, math, initialDay, startId }: Props) {
  const pool = useMemo(() => [...math, ...readingItems, ...studyMath, ...variants()], [math]);
  const today = useStudyDay(initialDay);
  const [results, save] = useStudyData<Result[]>(scope, "practice-log", []);
  const events = usePracticeLog(scope, results);
  function record(result: Result) {
    save((current) => [...current, result].slice(-3000));
  }
  if (tool === "analysis" || tool === "mistakes")
    return <ReviewTools tool={tool} scope={scope} events={events} pool={pool} today={today} />;
  if (tool === "rush" || tool === "sets" || tool === "adaptive" || tool === "challenge")
    return (
      <PracticeTools
        scope={scope}
        tool={tool}
        pool={pool}
        events={events}
        record={record}
        startId={startId}
      />
    );
}
