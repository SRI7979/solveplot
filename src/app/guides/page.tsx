import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EDUCATIONAL_GUIDES, guideHref } from "@/content/educational-guides";
import { SITE_ORIGIN, jsonLd, publicPageMetadata } from "@/lib/site-metadata";
import { GuideGlyph } from "./guide-glyph";
import styles from "./guides.module.css";

export const metadata = publicPageMetadata({ title: "SAT Math and Desmos Guides | SolvePlot", description: "Free SAT math guides with original worked examples, Desmos calculator entries, algebra alternatives, and practice answers.", path: "/guides" });

export default function GuidesPage() {
  const data = { "@context": "https://schema.org", "@type": "CollectionPage", name: "SAT Math and Desmos guides", url: `${SITE_ORIGIN}/guides`, description: "Original worked examples comparing practical calculator methods with algebra.", mainEntity: { "@type": "ItemList", itemListElement: EDUCATIONAL_GUIDES.map((guide, index) => ({ "@type": "ListItem", position: index + 1, url: `${SITE_ORIGIN}${guideHref(guide)}`, name: guide.title })) } };
  return <main className={styles.hub}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
    <header className={styles.hubHeading}>
      <p className={styles.eyebrow}>Guides</p>
      <h1>SAT math with Desmos</h1>
      <p className={styles.lede}>Worked examples, the calculator entries, and the algebra behind them. Free, and no sign-in.</p>
    </header>
    <section className={styles.cards} aria-label="Available guides">
      {EDUCATIONAL_GUIDES.map((guide, index) => <Link key={guide.slug} href={guideHref(guide)} className={styles.card} style={{ "--i": index } as React.CSSProperties}>
        <div className={styles.cardArt}><GuideGlyph kind={guide.example.chart} /></div>
        <div className={styles.cardBody}>
          <span className={styles.cardMeta}>{guide.shortTitle}</span>
          <h2>{guide.title}</h2>
          <p>{guide.description}</p>
        </div>
        <span className={styles.cardGo} aria-hidden="true"><ArrowRight size={16} /></span>
      </Link>)}
    </section>
    <section className={styles.start}>
      <h2>Where to start</h2>
      <ol>
        <li><span>Start with <Link href="/guides/desmos-sat">how to use Desmos for SAT Math</Link>: enter equations, read coordinates, and choose a method.</span></li>
        <li><span>Use <Link href="/guides/systems-of-equations">intersections for systems of equations</Link> and <Link href="/guides/quadratics">vertices and roots for quadratics</Link>.</span></li>
        <li><span>Learn <Link href="/guides/regression">linear and quadratic regression in Desmos</Link> when a question gives data for a model with unknown parameters.</span></li>
      </ol>
      <p>The interactive <Link href="/learn">Desmos skills lessons</Link> add guided checks and editable calculators after sign-in. These examples are original SolvePlot exercises, not official SAT questions. For test day, practice in Bluebook and follow <a href="https://satsuite.collegeboard.org/in-school-assessments/calculator-policy" target="_blank" rel="noreferrer">College Board’s current calculator policy</a>.</p>
    </section>
    <section className={styles.band}>
      <div><h2>Have a question to work through?</h2><p>Upload or type an SAT math problem and SolvePlot turns it into calculator steps and an explanation. You can look around before signing in.</p></div>
      <Link href="/solve" className={styles.primary}>Open the solver <ArrowRight size={16} /></Link>
    </section>
    <footer className={styles.documentFooter}><Link href="/updates">Product updates</Link><Link href="/faq">FAQ</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
  </main>;
}
