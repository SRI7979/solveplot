import { publicPageMetadata } from "@/lib/site-metadata";
import Link from "next/link";
import { PRODUCT_UPDATES } from "@/content/product-updates";
import { UpdateArticle } from "./update-article";
import styles from "./updates.module.css";

export const metadata = publicPageMetadata({
  title: "Updates | SolvePlot",
  description: "The latest SolvePlot releases: improvements to SAT math lessons, Desmos calculator methods, and your practice workspace.",
  path: "/updates",
});

const CATEGORIES = ["Learn", "Solver", "Workspace"] as const;

export default function UpdatesPage() {
  const dates = [...new Set(PRODUCT_UPDATES.map(update => update.date))];
  return <main className={styles.main} id="top">
    <header className={styles.heading}>
      <h1>Updates</h1>
      <p className={styles.lede}>See what changed in the solver, lessons, and question bank.</p>
      <p className={styles.latest}>Latest release <time dateTime={PRODUCT_UPDATES[0].date}>{dateLabel(PRODUCT_UPDATES[0].date)}</time></p>
    </header>
    {/* Radios sit before the feed so CSS :has() can filter it with no script. */}
    <div className={styles.feed}>
      <input type="radio" name="category" id="filter-all" data-filter="All" defaultChecked className={styles.radio} />
      {CATEGORIES.map(category => <input key={category} type="radio" name="category" id={`filter-${category}`} data-filter={category} className={styles.radio} />)}
      <div className={styles.filters} role="group" aria-label="Filter updates by area">
        <label htmlFor="filter-all">All<span>{PRODUCT_UPDATES.length}</span></label>
        {CATEGORIES.map(category => <label key={category} htmlFor={`filter-${category}`}>{category}<span>{PRODUCT_UPDATES.filter(update => update.category === category).length}</span></label>)}
      </div>
      <div className={styles.releases}>{dates.map(date => <section key={date} className={styles.release} aria-labelledby={`release-${date}`}>
        <h2 className={styles.releaseDate} id={`release-${date}`}><time dateTime={date}>{shortDate(date)}</time><span>{new Date(`${date}T12:00:00Z`).getUTCFullYear()}</span></h2>
        <div className={styles.entries}>{PRODUCT_UPDATES.filter(update => update.date === date).map(update => <UpdateArticle key={update.id} update={update} />)}</div>
      </section>)}</div>
    </div>
    <footer className={styles.footer}><Link prefetch={false} href="/">SolvePlot home</Link><a href="#top">Back to top ↑</a></footer>
  </main>;
}

function dateLabel(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
function shortDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
