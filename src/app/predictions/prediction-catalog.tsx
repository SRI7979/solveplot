"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Info, Search } from "lucide-react";
import { moduleKey, snapshotModule, type ModuleSnapshot } from "@/lib/prediction-attempt";
import type { PredictionModule, PredictionSectionCard, PredictionTile } from "@/lib/prediction-catalog";
import { countdownLabel, TEST_DAY, type PredictionForm } from "@/lib/predictions";
import type { BankDomain } from "@/lib/question-bank-types";
import { DOMAINS, DOMAIN_SHORT, domainOf } from "@/lib/prediction-score";
import BankMenu from "../question-bank/bank-menu";
import BankDiagram from "../question-bank/bank-diagram";
import { FORM_ART, predictionArt } from "./prediction-art";
import DifficultyMeter from "../question-bank/difficulty-meter";
import styles from "./prediction-catalog.module.css";

const SOURCES = [
  { name: "Strategic Test Prep’s December forecast", href: "https://www.strategictestprep.com/post/december-sat-predictions-2026-10-question-types-to-review-before-test-day", note: "Systems, transformations, vertices, units, and exponential change." },
  { name: "The Test Advantage’s math forecast", href: "https://thetestadvantage.com/blog/december-2026-sat-math-prediction", note: "Linear models, equations, and polynomial structure." },
  { name: "Regressify’s December selection", href: "https://regressify.lol/question-bank/?question=HB2-ADV-164", note: "Advanced examples including factor recognition." },
  { name: "PrepGenix’s December review", href: "https://prepgenix.com/blog/december-2026-sat-predictions/", note: "Coverage of data analysis and geometry." },
  { name: "College Board’s test structure", href: "https://satsuite.collegeboard.org/sat/whats-on-the-test/structure", note: "Each Math module has 22 questions and 35 minutes." },
];
const LEVELS = ["All", "Easy", "Medium", "Hard"] as const;
const PAGE_SIZE = 10;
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

/** Each module's saved attempt lives in this tab's sessionStorage, so it is read after hydration. */
function useSnapshots(scope: string, modules: PredictionModule[]): Map<PredictionForm, ModuleSnapshot> {
  const raw = useSyncExternalStore(
    notify => { window.addEventListener("pageshow", notify); return () => window.removeEventListener("pageshow", notify); },
    () => { try { return modules.map(module => sessionStorage.getItem(moduleKey(scope, module.form)) ?? "").join("\u0000"); } catch { return ""; } },
    () => "",
  );
  const now = useNow();
  return useMemo(() => {
    const saved = raw.split("\u0000");
    return new Map(modules.map((module, index) => [module.form, snapshotModule(saved[index] || null, module.ids, now)]));
  }, [raw, now, modules]);
}

const NEW: ModuleSnapshot = { phase: "new" };

function sectionModuleLabel(module: PredictionModule) {
  return module.section ? `Test ${module.section} · Module ${module.part}` : module.title;
}

function SectionTestCard({ section, modules, snapshots }: { section: PredictionSectionCard; modules: PredictionModule[]; snapshots: Map<PredictionForm, ModuleSnapshot> }) {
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
        <h3>{section.title}</h3>
        <p>{section.questions} questions <span aria-hidden="true">·</span> {section.minutes} min</p>
      </div>
    </div>
    <div className={styles.parts}>
      {parts.map(({ module, snapshot }) => <Link key={module.form} href={"/predictions?test=" + module.form} prefetch={false}
        aria-label={`${section.title}, Module ${module.part}, ${module.title}`}>
        <span>Module {module.part}{snapshot.phase === "finished" && <Check size={13} aria-label="Submitted" />}</span>
        <strong>{module.title}</strong>
      </Link>)}
    </div>
    <div className={styles.testFoot}>
      <Link className={styles.cta} href={"/predictions?section=" + section.id} prefetch={false}>{label}<ArrowRight size={16} aria-hidden="true" /></Link>
      {current.snapshot.phase === "live" && <span className={styles.live}>{minutesLeft(current.snapshot.secondsLeft)} · {current.snapshot.answered} answered</span>}
    </div>
  </article>;
}

function ModuleCard({ module, snapshot }: { module: PredictionModule; snapshot: ModuleSnapshot }) {
  const art = FORM_ART[module.form];
  const label = snapshot.phase === "finished" ? "View results" : snapshot.phase === "live" ? "Resume drill" : "Start drill";
  return <Link className={styles.drill} data-tone={art.tone} href={"/predictions?test=" + module.form} prefetch={false} aria-label={`${label}: ${module.title}`}>
    <span className={styles.thumb}><BankDiagram domain={art.domain} skill={art.skill} /></span>
    <span className={styles.drillCopy}><strong>{module.title}</strong>
      <small>{snapshot.phase === "live" ? `Resume · ${minutesLeft(snapshot.secondsLeft)}` : snapshot.phase === "finished" ? "View results" : `${module.ids.length} questions · ${module.minutes} min`}</small>
    </span>
    <ArrowRight size={16} aria-hidden="true" />
  </Link>;
}

export default function PredictionCatalog({ scope, tiles, modules, sections, daysLeft }: {
  scope: string; tiles: PredictionTile[]; modules: PredictionModule[]; sections: PredictionSectionCard[]; daysLeft: number;
}) {
  const [form, setForm] = useState<"all" | PredictionForm>("all");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("All");
  const [domain, setDomain] = useState<"all" | BankDomain>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const snapshots = useSnapshots(scope, modules);
  const term = search.trim().toLowerCase();
  const filtered = tiles.filter(tile => (form === "all" || tile.form === form)
    && (level === "All" || tile.difficulty === level)
    && (domain === "all" || domainOf(tile) === domain)
    && (!term || [tile.title, tile.topic, tile.id].some(value => value.toLowerCase().includes(term))));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const offset = current * PAGE_SIZE;
  const countdown = countdownLabel(daysLeft);
  const filtering = form !== "all" || level !== "All" || domain !== "all" || search !== "";
  function reset() {
    setForm("all"); setLevel("All"); setDomain("all"); setSearch(""); setPage(0);
  }

  return <div className={styles.page}>
    <header className={styles.hero}>
      <time className={styles.calendar} dateTime={`${TEST_DAY.year}-${TEST_DAY.month}-${String(TEST_DAY.day).padStart(2, "0")}`} aria-label={`SAT test day is ${TEST_DAY.weekday}, December ${TEST_DAY.day}`}>
        <span>Dec</span><b>{TEST_DAY.day}</b>
      </time>
      <div>
        <p className={styles.eyebrow}>SAT Math {countdown && <><span aria-hidden="true">·</span> {countdown}</>}</p>
        <h1>December predictions</h1>
        <p className={styles.lede}>{tiles.length} original practice questions based on the skills highlighted in December’s SAT forecasts.</p>
      </div>
    </header>

    <section id="forecast-tests" className={styles.section} aria-labelledby="timed-heading">
      <header className={styles.sectionHead}>
        <div><h2 id="timed-heading">Timed practice tests</h2><p>Take two modules for an estimated Math score out of 800.</p></div>
        <a className={styles.skipLink} href="#forecast-questions">Browse questions<ArrowDown size={15} aria-hidden="true" /></a>
      </header>
      <div className={styles.cards}>{sections.map(section => <SectionTestCard key={section.id} section={section} modules={modules} snapshots={snapshots} />)}</div>
      <h3 className={styles.drillHeading}><Clock3 size={16} aria-hidden="true" />Single-module drills</h3>
      <div className={styles.cards}>{modules.filter(module => module.section === null).map(module =>
        <ModuleCard key={module.form} module={module} snapshot={snapshots.get(module.form) ?? NEW} />)}</div>
    </section>

    <section id="forecast-questions" className={styles.section} aria-labelledby="questions-heading">
      <header className={styles.sectionHead}><h2 id="questions-heading">Practice questions</h2></header>
      <div className={styles.toolbar}>
        <label className={styles.search}><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search questions" placeholder="Search questions or topics" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} /></label>
        <div className={styles.filters}>
          <BankMenu label="Filter by domain" icon={null} value={domain} displayLabel={domain === "all" ? "All domains" : DOMAIN_SHORT[domain]}
            options={[{ value: "all", label: "All domains" }, ...DOMAINS.map(name => ({ value: name, label: DOMAIN_SHORT[name] }))]}
            onSelect={value => { setDomain(value as typeof domain); setPage(0); }} />
          <BankMenu label="Filter by difficulty" icon={null} value={level} displayLabel={level === "All" ? "All difficulties" : level}
            options={LEVELS.map(name => ({ value: name, label: name === "All" ? "All difficulties" : name }))}
            onSelect={value => { setLevel(value as typeof level); setPage(0); }} />
          <BankMenu label="Filter by module" icon={null} value={form} displayLabel={form === "all" ? "All modules" : sectionModuleLabel(modules.find(module => module.form === form)!)}
            options={[{ value: "all", label: "All modules" }, ...modules.map(module => ({ value: module.form, label: sectionModuleLabel(module) }))]}
            onSelect={value => { setForm(value as typeof form); setPage(0); }} />
          {filtering && <button type="button" className={styles.clear} onClick={reset}>Clear filters</button>}
        </div>
      </div>
      {filtered.length > 0 ? <ul className={styles.tiles}>{filtered.slice(offset, offset + PAGE_SIZE).map(tile => {
        const art = predictionArt(tile.skillId);
        return <li key={tile.id}>
          <Link className={styles.tile} data-tone={art.tone} data-difficulty={tile.difficulty} href={"/predictions?question=" + tile.id} prefetch={false}>
            <span className={styles.thumb}><BankDiagram domain={art.domain} skill={art.skill} /></span>
            <span className={styles.questionCopy}><small>{tile.topic}</small><strong>{tile.title}</strong><DifficultyMeter difficulty={tile.difficulty} /></span>
            <ArrowRight className={styles.tileArrow} size={16} aria-hidden="true" />
          </Link>
        </li>;
      })}</ul> : <div className={styles.empty}>No matching questions. <button type="button" onClick={reset}>Clear filters</button></div>}
      <div className={styles.pages}>
        <span role="status">{filtered.length ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, filtered.length)} of ${filtered.length} questions` : "0 questions"}</span>
        <div><button type="button" aria-label="Previous page of questions" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={16} /></button>
          <button type="button" aria-label="Next page of questions" disabled={current + 1 >= pageCount} onClick={() => setPage(current + 1)}><ChevronRight size={16} /></button></div>
      </div>
    </section>
    <details className={styles.sources}>
      <summary><Info size={16} aria-hidden="true" />Prediction sources<ChevronDown size={15} className={styles.caret} aria-hidden="true" /></summary>
      <p>SolvePlot wrote these questions around skills highlighted in published forecasts. The forecasts guide practice and cannot establish which questions will appear on test day.</p>
      <ul>{SOURCES.map(source => <li key={source.href}><a href={source.href} target="_blank" rel="noreferrer">{source.name}</a><span>{source.note}</span></li>)}</ul>
    </details>
  </div>;
}
