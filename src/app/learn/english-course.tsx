"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Check,
  ChevronRight,
  Flag,
  Play,
  Search,
} from "lucide-react";
import { type CSSProperties } from "react";
import { useStudyData } from "@/components/study/use-study-data";
import {
  englishGroups,
  englishLessons,
  englishHref,
} from "@/content/english-lessons";
import {
  type EnglishProgress,
  progressKey,
  report,
  suggest,
} from "./english-progress";
import { EnglishArt } from "./english-visuals";
import FinalCard from "./final/final-card";
import ProgressReport from "./progress-report";
import s from "./learn.module.css";
import english from "./english.module.css";

const sections = ["Ideas", "Structure", "Expression", "Conventions"];
const units = englishGroups.map((group, index) => ({
  ...group,
  group: sections[index],
}));

export function EnglishStart({ scope }: { scope: string }) {
  const [progress] = useStudyData<EnglishProgress>(scope, progressKey, {});
  const { next, action } = suggest(progress);
  return (
    <Link prefetch={false} href={englishHref(next)}>
      {action}
      <ArrowRight size={16} />
    </Link>
  );
}

export default function EnglishCourse({
  scope,
  query,
  clearSearch,
}: {
  scope: string;
  query: string;
  clearSearch: () => void;
}) {
  const [progress] = useStudyData<EnglishProgress>(scope, progressKey, {});
  const { next, action, label } = suggest(progress);
  const groups = units
    .map((g, i) => ({
      ...g,
      index: i,
      lessons: g.lessons.filter((l) =>
        [l.title, l.description, l.concept, l.domain, g.title]
          .join(" ")
          .toLowerCase()
          .includes(query),
      ),
    }))
    .filter((g) => g.lessons.length);
  const count = groups.reduce((n, g) => n + g.lessons.length, 0);
  return (
    <section
      id="learn-catalog-panel"
      role="tabpanel"
      aria-labelledby="learn-tab-english"
      tabIndex={0}
      className={s.catalog}
    >
      {!query && (
        <>
          <header className={s.overviewHeader}>
            <div className={s.pathHeading}>
              <span className={s.courseMark}>
                <BookOpenText size={24} />
              </span>
              <div>
                <h2>Reading and Writing</h2>
                <p>
                  {englishLessons.length} lessons · {units.length} checkpoints · 1 final
                </p>
              </div>
            </div>
          </header>
          <Link prefetch={false} href={englishHref(next)} className={s.continueCard}>
            <div className={s.continueArt}>
              <EnglishArt
                slug={
                  next.checkpoint
                    ? units.find((g) => g.checkpoint === next)!.lessons[0].slug
                    : next.slug
                }
              />
            </div>
            <div className={s.continueCopy}>
              <span className={s.continueLabel}>{label}</span>
              <h3>{next.title}</h3>
              <p>{next.description}</p>
            </div>
            <span className={s.continueAction}>
              {action === "Continue" && <Play size={15} fill="currentColor" />}
              {action}
              <ArrowRight size={18} />
            </span>
          </Link>
          <ProgressReport
            title="English"
            lessons={englishLessons}
            units={units}
            {...report(progress)}
          />
        </>
      )}
      <div className={s.catalogHeading}>
        <h2>{query ? "Search results" : "All lessons"}</h2>
        <p role="status">
          {count} {count === 1 ? "lesson" : "lessons"}
        </p>
      </div>
      {groups.map((group) => {
        const checked = progress[group.checkpoint.slug];
        return (
          <section
            key={group.id}
            className={s.group}
            aria-labelledby={"group-" + group.id}
          >
            <header className={s.groupHeading}>
              <span className={s.levelNumber} aria-hidden="true">
                {group.index + 1}
              </span>
              <div>
                <span className={s.level}>{group.domain}</span>
                <h3 id={"group-" + group.id}>{group.title}</h3>
                <p>{group.description}</p>
              </div>
              <span className={s.groupCount}>
                {
                  group.lessons.filter(
                    (l) => progress[l.slug]?.best !== undefined,
                  ).length
                }{" "}
                / {group.lessons.length} complete
              </span>
            </header>
            <ul className={s.lessons + " " + english.lessons}>
              {group.lessons.map((lesson, i) => {
                const entry = progress[lesson.slug];
                const done = entry?.best !== undefined;
                const started = entry && !entry.finished;
                const isNext = next === lesson && !done;
                return (
                  <li
                    key={lesson.slug}
                    style={{ "--card-order": i } as CSSProperties}
                  >
                    <Link prefetch={false}
                      href={englishHref(lesson)}
                      className={s.lesson}
                      data-completed={done}
                      data-next={isNext}
                    >
                      <div className={s.lessonArt + " " + english.art}>
                        <EnglishArt slug={lesson.slug} />
                        <span className={s.lessonNumber}>
                          {englishLessons.indexOf(lesson) + 1}
                        </span>
                        {done && (
                          <span className={s.completedStamp}>
                            <Check size={15} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <div className={s.lessonText}>
                        <div className={s.lessonMeta}>
                          {done ? (
                            <span className={s.completedLabel}>
                              <Check size={12} />
                              {started ? "Completed · reviewing" : "Completed"}
                            </span>
                          ) : started ? (
                            <span className={s.startedLabel}>In progress</span>
                          ) : (
                            <span>
                              {group.index < 2 ? "Reading" : "Writing"}
                            </span>
                          )}
                          {isNext && !started && (
                            <span className={s.nextLabel}>Up next</span>
                          )}
                        </div>
                        <h4>{lesson.title}</h4>
                        <p>{lesson.description}</p>
                        <span className={s.lessonAction}>
                          {started
                            ? "Continue lesson"
                            : done
                              ? "Review lesson"
                              : "Start lesson"}
                          <ArrowRight size={17} />
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {!query && (
              <Link prefetch={false}
                href={englishHref(group.checkpoint)}
                className={s.checkpoint}
                data-completed={checked?.best !== undefined}
              >
                <span className={s.checkpointIcon}>
                  {checked?.best !== undefined ? (
                    <Check size={20} />
                  ) : (
                    <Flag size={20} />
                  )}
                </span>
                <span>
                  <strong>{group.checkpoint.title}</strong>
                  <small>
                    {checked?.best !== undefined
                      ? "Completed · Best score " +
                        checked.best +
                        " / " +
                        group.checkpoint.questions.length
                      : group.checkpoint.description}
                  </small>
                </span>
                <span className={s.checkpointAction}>
                  {checked && !checked.finished
                    ? "Continue"
                    : checked
                      ? "Try again"
                      : "Take checkpoint"}
                  <ChevronRight size={18} />
                </span>
              </Link>
            )}
          </section>
        );
      })}
      {!query && <FinalCard track="english" scope={scope} />}
      {!count && (
        <div className={s.empty}>
          <Search size={25} />
          <h3>No lessons found</h3>
          <p>Try another search</p>
          <button type="button" className={s.clearButton} onClick={clearSearch}>
            Clear search
          </button>
        </div>
      )}
    </section>
  );
}
