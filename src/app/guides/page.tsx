import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen } from "lucide-react";
import { EDUCATIONAL_GUIDES, guideHref } from "@/content/educational-guides";
import { SITE_ORIGIN, jsonLd, publicPageMetadata } from "@/lib/site-metadata";
import { GUIDE_CALCULATOR_THUMBNAILS } from "@/content/guide-calculator-images";
import styles from "./guides.module.css";

export const metadata = publicPageMetadata({ title: "SAT Math and Desmos Guides | SolvePlot", description: "Free SAT math guides with original worked examples, Desmos calculator entries, algebra alternatives, and practice answers.", path: "/guides" });

export default function GuidesPage() {
  const data = { "@context": "https://schema.org", "@type": "CollectionPage", name: "SAT Math and Desmos guides", url: `${SITE_ORIGIN}/guides`, description: "Original worked examples comparing practical calculator methods with algebra.", mainEntity: { "@type": "ItemList", itemListElement: EDUCATIONAL_GUIDES.map((guide, index) => ({ "@type": "ListItem", position: index + 1, url: `${SITE_ORIGIN}${guideHref(guide)}`, name: guide.title })) } };
  return <main className={styles.hub}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
    <header className={styles.hubHeading}>
      <p className={styles.eyebrow}>Guides</p>
      <h1>SAT math with Desmos</h1>
      <p className={styles.lede}>Follow examples for entering equations, reading graphs, and fitting models in Desmos. Then try a question yourself.</p>
    </header>
    <Link prefetch={false} href="/guides/desmos-sat" className={styles.startCard}>
      <span className={styles.startIcon}><BookOpen size={24} aria-hidden="true" /></span>
      <span><strong>New to Desmos?</strong><span>Start with the basics: enter an equation and read its graph.</span></span>
      <ArrowRight size={20} aria-hidden="true" />
    </Link>
    <div className={styles.catalogHeading}><h2>Explore the guides</h2><span>Free to read · No sign-in</span></div>
    <section className={styles.cards} aria-label="Available guides">
      {EDUCATIONAL_GUIDES.map(guide => {
        const capture = GUIDE_CALCULATOR_THUMBNAILS[guide.slug];
        return <Link prefetch={false} key={guide.slug} href={guideHref(guide)} className={styles.card}>
          <div className={styles.cardArt}><Image unoptimized src={capture.src} alt={capture.alt} width={capture.width} height={capture.height} sizes="(max-width: 700px) 100vw, 540px" /></div>
          <div className={styles.cardBody}>
            <span className={styles.cardMeta}>{guide.shortTitle}</span>
            <h3>{guide.title}</h3>
            <p>{guide.description}</p>
            <span className={styles.cardGo}>Read guide <ArrowRight size={18} aria-hidden="true" /></span>
          </div>
        </Link>;
      })}
    </section>
    <section className={styles.start}>
      <h2>Where to start</h2>
      <ol>
        <li><span>Start with <Link prefetch={false} href="/guides/desmos-sat">how to use Desmos for SAT Math</Link>: enter equations, read coordinates, and choose a method.</span></li>
        <li><span>Use <Link prefetch={false} href="/guides/systems-of-equations">intersections for systems of equations</Link> and <Link prefetch={false} href="/guides/quadratics">vertices and roots for quadratics</Link>.</span></li>
        <li><span>Learn <Link prefetch={false} href="/guides/regression">linear and quadratic regression in Desmos</Link> when a question gives data for a model with unknown parameters.</span></li>
      </ol>
      <p>The interactive <Link prefetch={false} href="/learn">Desmos skills lessons</Link> add guided checks and editable calculators after sign-in. These examples are original SolvePlot exercises, not official SAT questions. For test day, practice in Bluebook and follow <a href="https://satsuite.collegeboard.org/in-school-assessments/calculator-policy" target="_blank" rel="noreferrer">College Board’s current calculator policy</a>.</p>
    </section>
    <section className={styles.band}>
      <div><h2>Have a question to work through?</h2><p>Upload or type an SAT math problem and SolvePlot turns it into calculator steps and an explanation. You can look around before signing in.</p></div>
      <Link prefetch={false} href="/solve" className={styles.primary}>Open the solver <ArrowRight size={16} /></Link>
    </section>
    <footer className={styles.documentFooter}><Link prefetch={false} href="/updates">Product updates</Link><Link prefetch={false} href="/faq">FAQ</Link><Link prefetch={false} href="/privacy">Privacy</Link><Link prefetch={false} href="/terms">Terms</Link></footer>
  </main>;
}
