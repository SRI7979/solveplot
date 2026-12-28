import Image from "next/image";
import { LUNA_COMPARISON, type ProductUpdate } from "@/content/product-updates";
import styles from "./updates.module.css";

const screenshots = {
  "sat-home": { file: "sat-home-20261227", width: 1440, height: 900, alt: "The SolvePlot SAT homepage with a graphed equation, a link to the Tutor and a practice test button", caption: "Start with the Tutor or jump straight into a timed Math test." },
  calendar: { file: "calendar-20261222", width: 345, height: 298, alt: "December calendar with a circular highlight on the 13th and a filled circle on the 22nd", caption: "The lighter circle shows the date under the pointer." },
  tutor: { file: "tutor-20261222", width: 888, height: 763, alt: "SolvePlot Tutor explaining how to solve a linear equation in Desmos", caption: "A sample conversation with suggested follow-up questions." },
  headers: { file: "headers-20261222", width: 1156, height: 213, alt: "Vocabulary header with light text over deep blue and violet clouds", caption: "The Vocabulary header in dark mode." },
  navigator: { file: "navigator-20261222", width: 460, height: 349, alt: "Question navigator with a color key and numbered tiles", caption: "Use the color key to spot questions to revisit. This example shows sample progress." },
  "practice-tests": {
    file: "practice-tests-20261209", width: 1152, height: 540,
    alt: "Two SAT Math practice test cards with graph illustrations and a locked Coming soon panel below",
    caption: "The Practice Tests page on December 9, 2026. Each test contains 44 questions across two timed modules.",
  },
  reading: { file: "reading-pages-20261101", width: 1440, height: 1000, alt: "SolvePlot’s dark guide directory with topic previews and plain, unnumbered guide labels", caption: "The guide directory in this release. Worked examples remain public and do not require sign-in." },
  landing: { file: "homepage-refresh", width: 1425, height: 860, alt: "SolvePlot homepage with scenic artwork, the solver introduction, product screenshots, and separate glass navigation bubbles", caption: "The refreshed homepage uses SolvePlot's existing artwork and logo, with screenshots and direct links to the main features." },
  guides: { file: "public-guides", width: 1440, height: 1000, alt: "SolvePlot public guide directory with worked topics for Desmos, systems, regression, and quadratics", caption: "The public guide directory. Each topic opens a complete worked example without requiring sign-in." },
  loading: { file: "loading-layouts", width: 790, height: 288, alt: "Solver and Learn loading layouts, with an upload area for Solver and course cards for Learn", caption: "Actual loading components captured as static previews. Each follows the page it is about to display." },
  solver: { file: "solver-workspace", width: 1145, height: 1099, alt: "SolvePlot's public sample with a bracket regression and a checked readout in Desmos", caption: "Current public demo: calculator entries beside the explanation. This illustrates the workspace, not a new benchmark result." },
  lesson: { file: "lesson-player", width: 1369, height: 965, alt: "Introduction to Desmos in the lesson player", caption: "The current Introduction lesson. Teaching, examples, and exercises share the same lesson player." },
  free: { file: "free-access", width: 901, height: 325, alt: "Homepage invitation to open SolvePlot, with Completely free beneath it", caption: "Free access is stated beside the homepage's main action." },
  tabs: { file: "learning-tabs", width: 325, height: 52, alt: "Desmos skills and SAT math course tabs with Desmos skills selected", caption: "The two courses share a sliding selection indicator. Still screenshot of the selected state." },
  progress: { file: "learn-progress", width: 1069, height: 374, alt: "Learn overview showing lessons finished, first-try accuracy, and checkpoints", caption: "Current course overview with an empty progress state. Historical wording has changed in later releases." },
  catalog: { file: "lesson-catalog", width: 1069, height: 813, alt: "Beginner course cards for functions, graphing equations, tables, and intersections", caption: "Current beginner section of the Desmos skills course." },
} as const;

const bankShots = {
  catalog: { file: "question-bank-catalog", width: 2400, height: 1500, alt: "The SolvePlot question bank in dark mode with Algebra and Problem-solving & data selected and sample progress on each topic card" },
  practice: { file: "question-bank-practice", width: 2400, height: 1500, alt: "A practice question with a wrong choice marked and explained, another choice crossed out, and Hint, Ask AI and Solution buttons along the bottom" },
  solution: { file: "question-bank-solution", width: 1200, height: 900, alt: "The two Desmos lines to enter for a ticket-pricing question, each with its explanation and a Copy button" },
  navigator: { file: "question-bank-navigator", width: 1200, height: 900, alt: "The question navigator for a 24-question set, with correct, incorrect and marked-for-review questions highlighted" },
} as const;

function BankShot({ shot, sizes }: { shot: typeof bankShots[keyof typeof bankShots]; sizes: string }) {
  return <a className={styles.screenshot} href={`/images/updates/${shot.file}.webp`} target="_blank" rel="noreferrer" aria-label={`Enlarge screenshot: ${shot.alt}`}>
    <Image unoptimized src={`/images/updates/${shot.file}.webp`} alt={shot.alt} width={shot.width} height={shot.height} sizes={sizes} />
    <span className={styles.enlarge}>View full size ↗</span>
  </a>;
}

export function UpdateVisual({ kind }: { kind: ProductUpdate["visual"] }) {
  if (kind === "bank") return <figure className={styles.visual} data-visual="bank">
    <BankShot shot={bankShots.catalog} sizes="(max-width: 760px) 100vw, 780px" />
    <div className={styles.shotStack}><BankShot shot={bankShots.practice} sizes="(max-width: 760px) 100vw, 780px" /></div>
    <div className={styles.shotPair}>
      <BankShot shot={bankShots.solution} sizes="(max-width: 760px) 50vw, 380px" />
      <BankShot shot={bankShots.navigator} sizes="(max-width: 760px) 50vw, 380px" />
    </div>
    <figcaption>The question bank as released: the topic catalog, a practice question after checking an answer, its Desmos solution, and the question navigator. Progress shown is sample data used for these screenshots.</figcaption>
  </figure>;
  if (kind === "brand") return <figure className={styles.visual}>
    <div className={styles.chart}>
      <div className={styles.chartHeading}><strong>SolvePlot</strong><span>The existing official icon</span></div>
      <Image unoptimized src="/icons/solveplot-192.png" alt="SolvePlot's blue graph mark on its existing rounded square background" width={96} height={96} />
    </div>
    <figcaption>The same SolvePlot artwork, now provided in square PNG sizes and a multi-size browser favicon.</figcaption>
  </figure>;
  if (kind === "benchmark") return <figure className={styles.visual}>
    <div className={styles.chart} role="img" aria-label="Single-request completion times: Sol Low 6.006 seconds, Luna Low 6.819 seconds, Luna Medium 9.764 seconds, Mini Low 17.322 seconds. Mini's answer was incorrect.">
      <div className={styles.chartHeading}><strong>Same problem. Four requests.</strong><span>Request completion time · seconds</span></div>
      {LUNA_COMPARISON.rows.map(row => <div className={styles.barRow} key={`${row.model}-${row.reasoning}`} data-current={row.current}><div><span>{row.model} {row.reasoning}</span><strong>{row.seconds.toFixed(2)} s</strong></div><div className={styles.barTrack}><i style={{ width: `${row.seconds / 18 * 100}%` }} /></div>{!row.correct && <small>Incorrect answer</small>}</div>)}
    </div>
    <figcaption>Recorded October 26. One compact text-only request per configuration, not full production solves. The complete results and limitations are below.</figcaption>
  </figure>;
  const shot = screenshots[kind];
  return <figure className={styles.visual} data-visual={kind}>
    <a className={styles.screenshot} href={`/images/updates/${shot.file}.webp`} target="_blank" rel="noreferrer" aria-label={`Enlarge screenshot: ${shot.alt}`}>
      <Image unoptimized src={`/images/updates/${shot.file}.webp`} alt={shot.alt} width={shot.width} height={shot.height} sizes="(max-width: 760px) 100vw, 780px" />
      <span className={styles.enlarge}>View full size ↗</span>
    </a>
    <figcaption>{shot.caption}</figcaption>
  </figure>;
}
