"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronDown, Clock3, Info } from "lucide-react";
import { moduleKey, snapshotModule, type ModuleSnapshot } from "@/lib/prediction-attempt";
import type { PredictionModule, PredictionTile } from "@/lib/prediction-catalog";
import { countdownLabel, TEST_DAY, type PredictionForm } from "@/lib/predictions";
import type { BankDifficulty } from "@/lib/question-bank-types";
import BankDiagram from "../question-bank/bank-diagram";
import DifficultyMeter from "../question-bank/difficulty-meter";
import DifficultyMix from "./difficulty-mix";
import { predictionArt } from "./prediction-art";
import styles from "./prediction-catalog.module.css";

const SOURCES = [
  { name: "Strategic Test Prep’s December forecast", href: "https://www.strategictestprep.com/post/december-sat-predictions-2026-10-question-types-to-review-before-test-day", note: "Systems, transformations, vertices, units, and exponential change." },
  { name: "The Test Advantage’s math forecast", href: "https://thetestadvantage.com/blog/december-2026-sat-math-prediction", note: "Linear models, equations, and polynomial structure." },
  { name: "Regressify’s December selection", href: "https://regressify.lol/question-bank/?question=HB2-ADV-164", note: "Advanced examples including factor recognition." },
  { name: "PrepGenix’s December review", href: "https://prepgenix.com/blog/december-2026-sat-predictions/", note: "Coverage of data analysis and geometry." },
  { name: "College Board’s test structure", href: "https://satsuite.collegeboard.org/sat/whats-on-the-test/structure", note: "Each fixed test uses the timing and length of one SAT Math module." },
];
const LEVELS = ["All", "Easy", "Medium", "Hard"] as const;
const TONE: Record<PredictionForm, "blue" | "violet"> = { mixed: "blue", advanced: "violet" };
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

/** Each test's saved attempt lives in this tab's sessionStorage, so it is read after hydration. */
function useSnapshots(scope: string, modules: PredictionModule[]): ModuleSnapshot[] {
  const raw = useSyncExternalStore(
    notify => { window.addEventListener("pageshow", notify); return () => window.removeEventListener("pageshow", notify); },
    () => { try { return modules.map(module => sessionStorage.getItem(moduleKey(scope, module.form)) ?? "").join("\u0000"); } catch { return ""; } },
    () => "",
  );
  const now = useNow();
  return useMemo(() => {
    const saved = raw.split("\u0000");
    return modules.map((module, index) => snapshotModule(saved[index] || null, module.ids, now));
  }, [raw, now, modules]);
}

function ModuleCard({ module, snapshot }: { module: PredictionModule; snapshot: ModuleSnapshot }) {
  const art = module.form === "mixed" ? { domain: "Algebra", skill: "linear-systems" } as const : { domain: "Advanced Math", skill: "nonlinear-functions" } as const;
  const count = module.ids.length;
  return <Link className={styles.module} data-tone={TONE[module.form]} href={"/predictions?test=" + module.form} prefetch={false}>
    <span className={styles.moduleArt}>
      <BankDiagram {...art} />
      <span className={styles.minutes}><Clock3 size={14} aria-hidden="true" />{module.minutes} min</span>
    </span>
    <span className={styles.moduleBody}>
      <h3>{module.title}</h3>
      <p>{module.description}</p>
      <DifficultyMix mix={module.mix} />
      <span className={styles.moduleFoot}>
        <span className={styles.status} data-phase={snapshot.phase}>
          {snapshot.phase === "live" ? <><b>In progress</b> {minutesLeft(snapshot.secondsLeft)}, {snapshot.answered} answered</>
            : snapshot.phase === "finished" ? <><b>Finished</b> {snapshot.answered} of {count} answered</>
            : <>{count} questions</>}
        </span>
        <span className={styles.cta}>{snapshot.phase === "live" ? "Resume test" : snapshot.phase === "finished" ? "View results" : "Start timed test"}<ArrowRight size={16} aria-hidden="true" /></span>
      </span>
    </span>
  </Link>;
}

export default function PredictionCatalog({ scope, tiles, modules, daysLeft }: { scope: string; tiles: PredictionTile[]; modules: PredictionModule[]; daysLeft: number }) {
  const [form, setForm] = useState<"all" | PredictionForm>("all");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("All");
  const snapshots = useSnapshots(scope, modules);
  const inForm = tiles.filter(tile => form === "all" || tile.form === form);
  const filtered = inForm.filter(tile => level === "All" || tile.difficulty === level);
  const countdown = countdownLabel(daysLeft);
  const filtering = form !== "all" || level !== "All";
  return <div className={styles.page}>
    <header className={styles.hero}>
      <div className={styles.leaf} aria-hidden="true"><span>Dec</span><b>{TEST_DAY.day}</b></div>
      <div className={styles.title}>
        <h1>December predictions</h1>
        <p className={styles.when}>{TEST_DAY.weekday}, December {TEST_DAY.day}{countdown && <span className={styles.chip}>{countdown}</span>}</p>
      </div>
      <p className={styles.lede}>{tiles.length} original SolvePlot questions built around the skills published December forecasts expect. Take a timed module, or practice one question at a time. Forecasts guide practice; they cannot tell you which questions will appear.</p>
    </header>

    <section aria-labelledby="timed-heading" className={styles.section}>
      <div className={styles.sectionHead}><h2 id="timed-heading">Timed tests</h2><p>Each one is a single SAT Math module: {modules[0]?.minutes} minutes and {modules[0]?.ids.length} questions.</p></div>
      <div className={styles.modules}>{modules.map((module, index) => <ModuleCard key={module.form} module={module} snapshot={snapshots[index]} />)}</div>
    </section>

    <section aria-labelledby="questions-heading" className={styles.section}>
      <div className={styles.sectionHead}><h2 id="questions-heading">Practice questions</h2><p role="status">{filtered.length} {filtered.length === 1 ? "question" : "questions"}</p></div>
      <div className={styles.toolbar}>
        <div className={styles.segmented} role="group" aria-label="Filter by test">
          {([{ id: "all", label: "All tests", total: tiles.length }, ...modules.map(module => ({ id: module.form, label: module.title, total: module.ids.length }))] as const).map(option =>
            <button type="button" key={option.id} aria-pressed={form === option.id} onClick={() => setForm(option.id)}>{option.label}<span>{option.total}</span></button>)}
        </div>
        <div className={styles.segmented} role="group" aria-label="Filter by difficulty">
          {LEVELS.map(name => <button type="button" key={name} aria-pressed={level === name} onClick={() => setLevel(name)}>{name}<span>{inForm.filter(tile => name === "All" || tile.difficulty === (name as BankDifficulty)).length}</span></button>)}
        </div>
      </div>
      {filtered.length === 0
        ? <div className={styles.empty}><p>No questions match these filters.</p><button type="button" onClick={() => { setForm("all"); setLevel("All"); }}>Show all questions</button></div>
        : <ul className={styles.tiles}>{filtered.map(tile => {
          const art = predictionArt(tile.topic);
          return <li key={tile.id}><Link className={styles.tile} data-tone={art.tone} href={"/predictions?question=" + tile.id} prefetch={false}>
            <span className={styles.tileArt}><BankDiagram domain={art.domain} skill={art.skill} /></span>
            <span className={styles.tileCopy}><small>{tile.topic}</small><strong>{tile.title}</strong><DifficultyMeter difficulty={tile.difficulty} /></span>
            <ArrowRight className={styles.go} size={17} aria-hidden="true" />
          </Link></li>;
        })}</ul>}
      {filtering && filtered.length > 0 && <button type="button" className={styles.reset} onClick={() => { setForm("all"); setLevel("All"); }}>Clear filters</button>}
    </section>

    <details className={styles.sources}>
      <summary><Info size={18} aria-hidden="true" />How we chose these questions<ChevronDown size={18} className={styles.caret} aria-hidden="true" /></summary>
      <p>SolvePlot wrote these questions around skills highlighted for December. Each worked answer links to its topic source. The forecasts guide practice and cannot establish which questions will appear on test day.</p>
      <ul>{SOURCES.map(source => <li key={source.href}><a href={source.href} target="_blank" rel="noreferrer">{source.name}</a><span>{source.note}</span></li>)}</ul>
    </details>
  </div>;
}
