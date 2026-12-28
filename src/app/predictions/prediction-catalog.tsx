"use client";

import {examStorage} from "@/lib/study-sync";
import { PlanBadge } from "@/components/plan-badge";
import { blockFeature } from "@/components/preview-actions";
import { paidTestPath } from "@/lib/predictions";
import { useGuestAuth } from "@/components/guest-auth-provider";
import Link from "next/link";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import { useMemo, useSyncExternalStore } from "react";
import { ArrowRight, Check } from "lucide-react";
import { moduleKey, snapshotModule, type ModuleSnapshot } from "@/lib/prediction-attempt";
import type { PredictionModule, PredictionSectionCard } from "@/lib/prediction-catalog";
import type { PredictionForm } from "@/lib/predictions";
import { TestPlot } from "@/components/cloud/Plots";
import styles from "./prediction-catalog.module.css";

type CatalogModule = Pick<PredictionModule, "form" | "part" | "title" | "ids">;

const minutesLeft = (seconds: number) => Math.max(1, Math.ceil(seconds / 60)) + " min left";
const NOW_STEP = 15_000;

/** A coarse clock for the "minutes left" readout; the server renders 0, so nothing differs at hydration. */
function useNow(): number {
  return useSyncExternalStore(
    notify => { const timer = setInterval(notify, NOW_STEP); return () => clearInterval(timer); },
    () => Math.floor(Date.now() / NOW_STEP) * NOW_STEP,
    () => 0,
  );
}

/** Each module's saved attempt lives in account storage, so it is read after hydration. */
function useSnapshots(scope: string | undefined, modules: CatalogModule[]): Map<PredictionForm, ModuleSnapshot> {
  const raw = useSyncExternalStore(
    notify => { window.addEventListener("pageshow", notify); window.addEventListener("study-data",notify); return () => {window.removeEventListener("pageshow", notify);window.removeEventListener("study-data",notify)}; },
    () => { if (!scope) return ""; try { return modules.map(module => examStorage.getItem(moduleKey(scope, module.form)) ?? "").join("\u0000"); } catch { return ""; } },
    () => "",
  );
  const now = useNow();
  return useMemo(() => {
    const saved = raw.split("\u0000");
    return new Map(modules.map((module, index) => [module.form, snapshotModule(saved[index] || null, module.ids, now)]));
  }, [raw, now, modules]);
}

const NEW: ModuleSnapshot = { phase: "new" };

function SectionPlot({ id }: { id: PredictionSectionCard["id"] }) {
  if (id === "1" || id === "2") return <TestPlot number={Number(id)} />;
  return <svg viewBox="-50 -50 100 100" className={styles.orbit} aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth=".46" strokeOpacity=".78">
    {Array.from({ length: 44 }, (_, i) => id === "3"
      ? <ellipse key={i} transform={`rotate(${i * 360 / 44})`} cx="14" rx="30" ry="14" />
      : <ellipse key={i} transform={`rotate(${i * 4})`} rx="43" ry={9 + i * .46} />)}
  </svg>;
}

function SectionTestCard({ section, modules, snapshots }: { section: PredictionSectionCard; modules: CatalogModule[]; snapshots: Map<PredictionForm, ModuleSnapshot> }) {
  const parts = section.forms.map(form => ({
    module: modules.find(module => module.form === form)!,
    snapshot: snapshots.get(form) ?? NEW,
  }));
  const [first, second] = parts;
  const complete = parts.every(part => part.snapshot.phase === "finished");
  const current = first.snapshot.phase === "finished" ? second : first;
  const label = complete ? "View results" : current.snapshot.phase === "live" ? `Resume Module ${current.module.part}`
    : first.snapshot.phase === "finished" ? "Start Module 2" : "Start practice test";

  return <article className={styles.testCard} data-section={section.id}>
    <div className={styles.testHeading}>
      <div>
        <h2>{section.title}</h2>
        <p>{section.questions} questions <span aria-hidden="true">·</span> {section.minutes} min</p>
      </div>
      <SectionPlot id={section.id} />
    </div>
    <div className={styles.parts}>
      {parts.map(({ module, snapshot }) => <Link key={module.form} href={"/practice-tests?test=" + module.form} prefetch={false}
        aria-label={`${section.title}, Module ${module.part}, ${module.title}`}>
        <span>Module {module.part}{snapshot.phase === "finished" && <Check size={13} aria-label="Submitted" />}</span>
        <strong>{module.title}</strong>
      </Link>)}
    </div>
    <div className={styles.testFoot}>
      <Link className={styles.cta} href={"/practice-tests?section=" + section.id} prefetch={false}>{label}<ArrowRight size={16} aria-hidden="true" /></Link>
      {section.id !== "1" && <PlanBadge feature="tests" />}
      {current.snapshot.phase === "live" && <span className={styles.live}>{minutesLeft(current.snapshot.secondsLeft)} · {current.snapshot.answered} answered</span>}
    </div>
  </article>;
}

export default function PracticeTestCatalog({ scope, modules, sections }: {
  scope: string | undefined; modules: CatalogModule[]; sections: PredictionSectionCard[];
}) {
  const { requestSignIn } = useGuestAuth();
  const snapshots = useSnapshots(scope, modules);
  return <div className={styles.page}>
    <WorkspaceBanner scene="tests" title="Practice tests" description="Each test has two timed Math modules with a fixed difficulty sequence. Finish both to see your estimated score out of 800.">
      {!scope && <button type="button" onClick={() => requestSignIn("test", "/practice-tests")}>Sign in to start <ArrowRight size={16} /></button>}
      <Link prefetch={false} href="/study/adaptive">Adaptive practice <ArrowRight size={16} /></Link>
      <Link prefetch={false} href="/question-bank">Question bank <ArrowRight size={16} /></Link>
    </WorkspaceBanner>
    <div className={styles.cards} onClickCapture={event => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="/practice-tests?"]');
      if (!link) return;
      if (paidTestPath(new URL(link.href).searchParams) && blockFeature("tests")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (scope) return;
      event.preventDefault();
      requestSignIn("test", link.pathname + link.search);
    }}>
      {sections.map(section => <SectionTestCard key={section.id} section={section} modules={modules} snapshots={snapshots} />)}
    </div>
  </div>;
}
