import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { EDUCATIONAL_GUIDES, getGuide, guideHref } from "@/content/educational-guides";
import { SITE_ORIGIN, jsonLd, publicPageMetadata } from "@/lib/site-metadata";
import { STUDY_LINKS } from "@/lib/study-links";
import { getLesson, getLessonHref } from "@/lib/learn-catalog";
import MathText from "@/components/math-text";
import { GUIDE_CALCULATOR_IMAGE_GROUPS } from "@/content/guide-calculator-images";
import { GuideFigure } from "../guide-figure";
import { CodeBlock } from "../copy-code";
import { GuideToc } from "../guide-toc";
import styles from "../guides.module.css";

const CONTENTS = [
  { id: "worked-example", label: "Worked example" },
  { id: "desmos-steps", label: "Desmos steps" },
  { id: "algebra", label: "Algebra" },
  { id: "methods", label: "Which method" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "questions", label: "Questions" },
  { id: "practice", label: "Practice" },
  { id: "keep-learning", label: "Keep learning" },
] as const;

export function generateStaticParams() { return EDUCATIONAL_GUIDES.map(guide => ({ slug: guide.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  return guide ? publicPageMetadata({ title: guide.seoTitle, description: guide.description, path: guideHref(guide) }) : {};
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const captures = GUIDE_CALCULATOR_IMAGE_GROUPS[guide.slug];
  const study = STUDY_LINKS.find(item => item.guide === guide.slug)!;
  const updated = new Date(`${guide.updated}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const url = `${SITE_ORIGIN}${guideHref(guide)}`;
  const data = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", "@id": `${url}#article`, headline: guide.title, dateModified: guide.updated, description: guide.description, mainEntityOfPage: url, url, inLanguage: "en-US", isAccessibleForFree: true, author: { "@type": "Organization", "@id": `${SITE_ORIGIN}/#organization`, name: "SolvePlot", url: SITE_ORIGIN }, publisher: { "@type": "Organization", "@id": `${SITE_ORIGIN}/#organization`, name: "SolvePlot", url: SITE_ORIGIN }, articleSection: "SAT Math and Desmos guides", about: [{ "@type": "Thing", name: "SAT Math" }, { "@type": "Thing", name: "Desmos graphing calculator" }], educationalLevel: "Secondary school", citation: guide.sources.map(source => source.url) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN }, { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_ORIGIN}/guides` }, { "@type": "ListItem", position: 3, name: guide.shortTitle, item: url }] },
  ] };
  return <main className={styles.articleMain}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
    <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link prefetch={false} href="/guides"><ArrowLeft size={14} />Guides</Link><span aria-hidden="true">/</span><span>{guide.shortTitle}</span></nav>
    <div className={styles.articleGrid}>
      <article className={styles.article}>
        <header className={styles.articleHeading}>
          <p className={styles.eyebrow}>{guide.shortTitle}</p>
          <h1>{guide.title}</h1>
          <p className={styles.updated}>By SolvePlot · Updated <time dateTime={guide.updated}>{updated}</time></p>
          <p className={styles.answer}><b>Short answer</b>{guide.answer}</p>
        </header>
        <div className={styles.prose}>
          {guide.introduction.map(p => <p key={p}><MathText>{p}</MathText></p>)}
          <section className={styles.section}><h2>{guide.concept.heading}</h2>{guide.concept.paragraphs.map(p => <p key={p}><MathText>{p}</MathText></p>)}</section>
          {guide.sections.slice(0, 1).map(section => <section className={styles.section} id={section.id} key={section.id}><h2>{section.heading}</h2>{section.paragraphs.map(p => <p key={p}><MathText>{p}</MathText></p>)}{section.rows && <CodeBlock code={section.rows.join("\n")} />}{captures.sections[section.id]?.map(imageId => <GuideFigure key={imageId} imageId={imageId} />)}</section>)}
          <section className={styles.section} id="worked-example"><p className={styles.kicker}>Original example</p><h2>Work through the question</h2>
            <div className={styles.problem}><p><MathText>{guide.example.question}</MathText></p><span>Answer <strong><MathText>{guide.example.answer}</MathText></strong></span></div>
            <GuideFigure imageId={captures.worked} />
            <h3 id="desmos-steps">What to enter in Desmos</h3>
            {guide.example.table && <>
              <p>Choose + → Table and copy these pairs into the default columns. Then enter the expressions below in separate rows after the table.</p>
              <table className={styles.dataTable}><caption>{guide.example.table.caption}</caption><thead><tr>{guide.example.table.columns.map(column => <th scope="col" key={column}><MathText>{`$${column}$`}</MathText></th>)}</tr></thead><tbody>{guide.example.table.values.map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody></table>
            </>}
            <p>{guide.slug === "regression" ? <>Underscores create subscripts. The tilde <code>~</code> fits the parameters to the table; do not add sliders for them.</> : "Use one expression row for each entry. Copy the signs and parentheses exactly."}</p>
            <ol className={styles.steps}>{guide.example.rows.map(row => <li key={row.entry}><CodeBlock code={row.entry} /><p>{row.purpose}</p></li>)}</ol>
            <h3>Read the result</h3><p>{guide.example.readout}</p>
            <div className={styles.check}><strong><Check size={16} aria-hidden="true" />Check it</strong><p><MathText>{guide.example.check}</MathText></p></div>
            <p className={styles.calcLink}><a href="https://www.desmos.com/calculator" target="_blank" rel="noreferrer">Try the entries in Desmos <ArrowUpRight size={14} /></a></p>
          </section>
          <section className={styles.section} id="algebra"><h2>The algebraic solution</h2><ol className={styles.algebra}>{guide.algebra.map(p => <li key={p}><MathText>{p}</MathText></li>)}</ol></section>
          <section className={styles.section} id="methods"><h2>When is each method useful?</h2><div className={styles.methodPair}><div><h3>Use Desmos when</h3><p>{guide.calculatorWhen}</p></div><div><h3>Use algebra when</h3><p>{guide.algebraWhen}</p></div></div></section>
          {guide.sections.slice(1).map(section => <section className={styles.section} id={section.id} key={section.id}><h2>{section.heading}</h2>{section.paragraphs.map(p => <p key={p}><MathText>{p}</MathText></p>)}{section.rows && <CodeBlock code={section.rows.join("\n")} />}{captures.sections[section.id]?.map(imageId => <GuideFigure key={imageId} imageId={imageId} />)}</section>)}
          <section className={styles.section} id="mistakes"><h2>Common mistakes to avoid</h2><ul className={styles.pitfalls}>{guide.pitfalls.map(p => <li key={p}>{p}</li>)}</ul></section>
          <section className={styles.section} id="questions"><h2>Common questions</h2>{guide.questions.map(item => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}</section>
          <section className={styles.section} id="practice"><h2>Try one yourself</h2><p><MathText>{guide.practice.question}</MathText></p><details className={styles.practice}><summary>See the answer and steps</summary><div><strong><MathText>{guide.practice.answer}</MathText></strong><p><MathText>{guide.practice.explanation}</MathText></p><p>Desmos entries:</p><CodeBlock code={guide.practice.rows.join("\n")} /><GuideFigure imageId={captures.practice} /></div></details></section>
          <section className={styles.section} id="keep-learning"><h2>Keep learning and practice</h2><p>Use the interactive lessons for guided checks, or try a related Question Bank topic. Lessons and full question access require sign-in; the bank also has a free sample.</p><ul className={styles.pitfalls}>{study.lessons.map(slug => { const lesson = getLesson(slug)!; return <li key={slug}><Link prefetch={false} href={getLessonHref(lesson)}>{lesson.title} lesson</Link></li>; })}<li><Link prefetch={false} href={`/question-bank?skill=${study.skills[0]}`}>{study.practiceLabel}</Link></li><li><Link prefetch={false} href="/solve">Work through your own SAT math question in the solver</Link></li></ul></section>
          <section className={styles.sources}><h2>Calculator references</h2><p>The examples above are original. These official resources explain the calculator features and test-day rules.</p><ul>{guide.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight size={12} /></a></li>)}</ul></section>
        </div>
        <section className={styles.related}><h2>Related guides</h2><div>{guide.related.map(slug => { const related = getGuide(slug)!; return <Link prefetch={false} href={guideHref(related)} key={slug}><span>{related.shortTitle}</span><ArrowRight size={16} /></Link>; })}</div></section>
        <section className={styles.band}><div><h2>See the steps for your own question</h2><p>Upload or type an SAT math problem in SolvePlot to work through a calculator method and its explanation.</p></div><Link prefetch={false} href="/solve" className={styles.primary}>Open SolvePlot <ArrowRight size={16} /></Link></section>
      </article>
      <aside className={styles.rail}><GuideToc items={[{ id: guide.sections[0].id, label: "Getting started" }, ...CONTENTS]} /></aside>
    </div>
    <footer className={styles.documentFooter}><Link prefetch={false} href="/guides">All guides</Link><Link prefetch={false} href="/updates">Product updates</Link><Link prefetch={false} href="/privacy">Privacy</Link></footer>
  </main>;
}
