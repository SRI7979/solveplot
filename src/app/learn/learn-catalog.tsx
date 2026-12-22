"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, BookOpen, ChartNoAxesCombined, ChevronRight, Flag, GraduationCap, Search, X } from "lucide-react";
import { LEARN_PATHS, LESSONS, getLessonHref, type LearnPathId } from "@/lib/learn-catalog";
import { checkpointHref, getLearningUnits } from "@/lib/learning-path";
import { useGuestAuth } from "@/components/guest-auth-provider";
import styles from "./learn.module.css";

const subscribeToHydration = () => () => {};

export default function LearnCatalog({ initialPath = "desmos", signInNext }: { initialPath?: LearnPathId; progressScope?: string; signInNext?: string }) {
  const { isGuest, requireSignIn } = useGuestAuth();
  const promptedTarget = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!signInNext || promptedTarget.current === signInNext || !isGuest) return;
    promptedTarget.current = signInNext;
    requireSignIn("lesson", signInNext);
    // Closing the dialog should leave a normal, shareable catalog URL.
    window.history.replaceState(null, "", initialPath === "sat" ? "/learn?path=sat" : "/learn");
  }, [initialPath, isGuest, requireSignIn, signInNext]);
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [pathId, setPathId] = useState<LearnPathId>(initialPath);
  const [query, setQuery] = useState("");
  const pathButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const path = LEARN_PATHS.find((item) => item.id === pathId)!;
  const search = query.trim().toLowerCase();
  const lessons = LESSONS.filter((lesson) => lesson.path === pathId);
  const matches = lessons.filter((lesson) => `${lesson.title} ${lesson.description} ${lesson.category}`.toLowerCase().includes(search));
  const matchingSlugs = new Set(matches.map((lesson) => lesson.slug));
  const groups = getLearningUnits(pathId)
    .map((unit) => ({ ...unit, lessons: unit.lessons.filter((lesson) => matchingSlugs.has(lesson.slug)) }))
    .filter((unit) => unit.lessons.length > 0);

  function selectPath(id: LearnPathId) {
    setPathId(id);
    setQuery("");
    window.history.replaceState(null, "", id === "sat" ? "/learn?path=sat" : "/learn");
  }

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div className={styles.title}>
          <span className={styles.pageIcon}><BookOpen size={24} /></span>
          <div><h1>Learn</h1><p>Lessons with a calculator beside you.</p></div>
        </div>
        <Link href="/solve" className={`secondaryButton ${styles.solverLink}`}>Open solver <ArrowUpRight size={16} /></Link>
      </header>

      <div className={styles.toolbar}>
        <div className={`segmentedControl ${styles.paths}`} role="tablist" aria-label="Learning paths">
          {LEARN_PATHS.map((item, index) => {
            const Icon = item.id === "desmos" ? ChartNoAxesCombined : GraduationCap;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`learn-tab-${item.id}`}
                className="choiceControl"
                disabled={!hydrated}
                aria-selected={pathId === item.id}
                aria-controls="learn-catalog-panel"
                tabIndex={pathId === item.id ? 0 : -1}
                ref={(element) => { pathButtons.current[index] = element; }}
                onClick={() => selectPath(item.id)}
                onKeyDown={(event) => {
                  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                  event.preventDefault();
                  const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? LEARN_PATHS.length - 1 : 1 - index;
                  selectPath(LEARN_PATHS[nextIndex].id);
                  pathButtons.current[nextIndex]?.focus();
                }}
              >
                <Icon size={18} /><span>{item.id === "sat" ? "SAT math" : item.title}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.search} role="search">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a lesson" aria-label={`Search ${path.title}`} />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
        </div>
      </div>

      <section id="learn-catalog-panel" role="tabpanel" aria-labelledby={`learn-tab-${pathId}`} tabIndex={0} className={styles.catalog}>
        <p className={styles.count} role="status">{matches.length} {search ? "matching " : ""}{matches.length === 1 ? "topic" : "topics"}</p>
        {groups.map((unit) => (
          <section key={unit.id} className={styles.group} aria-labelledby={`group-${unit.id}`}>
            <header className={styles.groupHeading}>
              <h2 id={`group-${unit.id}`}>{unit.group}</h2>
              <p>{unit.lessons.length} {unit.lessons.length === 1 ? "topic" : "topics"}</p>
            </header>
            <div className={styles.groupContent}>
              <ul className={styles.lessons}>
                {unit.lessons.map((lesson) => (
                  <li key={lesson.slug}>
                    <Link href={getLessonHref(lesson)} className={styles.lesson} prefetch={isGuest ? false : undefined}
                      onNavigate={(event) => { if (requireSignIn("lesson", getLessonHref(lesson))) event.preventDefault(); }}>
                      <div className={styles.lessonText}><h3>{lesson.title}</h3><p>{lesson.description}</p></div>
                      <span className={styles.lessonAction}><span>Open lesson</span><ChevronRight size={20} aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
              {!search && (
                <Link href={checkpointHref(unit.id)} className={styles.checkpoint} aria-label={`${unit.group} section checkpoint, 4 questions`}
                  prefetch={isGuest ? false : undefined}
                  onNavigate={(event) => { if (requireSignIn("lesson", checkpointHref(unit.id))) event.preventDefault(); }}>
                  <Flag size={15} aria-hidden="true" /><span>Section checkpoint <span className={styles.checkpointCount}>· 4 questions</span></span><ChevronRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        ))}
        {!matches.length && (
          <div className={styles.empty}>
            <h2>No lessons found</h2><p>Try another topic or clear your search.</p>
            <button type="button" className="secondaryButton" onClick={() => setQuery("")}>Clear search</button>
          </div>
        )}
      </section>
    </div>
  );
}
