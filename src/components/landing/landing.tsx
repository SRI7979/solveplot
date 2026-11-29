import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { LandingFooter } from "./landing-details";
import { PublicGuides } from "./public-guides";
import { QuestionList } from "./question-list";
import { LANDING_QUESTIONS } from "./questions";
import { LandingPrototype } from "./landing-prototype";
import styles from "./landing-prototype.module.css";

/** Landing-only prototype. Screenshots use the real components with sample content. */
export function Landing() {
  return <LandingPrototype>
    <div className={styles.creamSection}>
      <section className={`${styles.container} ${styles.features}`} aria-label="What SolvePlot includes">
        <article data-reveal><h2>Desmos steps</h2><p>Know what to enter, where to click, and how to read the answer.</p></article>
        <article data-reveal><h2>Algebra explanations</h2><p>Compare calculator methods with traditional algebra when another approach is available.</p></article>
        <article data-reveal><h2>Free to use</h2><p>No subscription or payment details. Usage limits keep the service available to everyone.</p></article>
      </section>
      <section className={`${styles.container} ${styles.productSection}`} aria-labelledby="solution-title">
        <div className={styles.sectionCopy} data-reveal>
          <span className={styles.sectionLabel}>Solver</span>
          <h2 id="solution-title">See how to get<br />the answer</h2>
          <p>Follow the Desmos method one line at a time. Each entry comes with an explanation of what it does and where to find the result.</p>
          <p>When another approach is available, compare it with the algebra explanation.</p>
          <Link href="/solve" className={styles.textLink}>Try the solver <ArrowRight size={18} /></Link>
        </div>
        <figure className={`${styles.screenshot} ${styles.solverScreenshot}`} data-reveal>
          <Image src="/images/landing/solver-explanation.webp" width={739} height={1080} sizes="(max-width: 900px) 85vw, 430px" alt="SolvePlot's bracket regression example, showing answer 248 and the first calculator entry with its explanation" />
          <figcaption>A worked example in SolvePlot</figcaption>
        </figure>
      </section>
    </div>
    <div className={styles.darkSection}>
      <section className={`${styles.container} ${styles.productSection} ${styles.visualFirst}`} aria-labelledby="learn-title">
        <figure className={styles.screenshot} data-reveal>
          <Image src="/images/landing/learn-dashboard.webp" width={1320} height={984} sizes="(max-width: 900px) 92vw, 58vw" alt="The Learn dashboard with Desmos skills, lesson progress, checkpoints, and the Introduction to Desmos lesson" />
          <figcaption>Desmos skills in the Learn dashboard</figcaption>
        </figure>
        <div className={styles.sectionCopy} data-reveal>
          <span className={styles.sectionLabel}>Learn</span>
          <h2 id="learn-title">Build your<br />Desmos skills</h2>
          <p>Start with graphing equations, then work through tables, regression, and more advanced techniques.</p>
          <p>See which lessons you’ve finished and pick up where you left off.</p>
          <Link href="/learn" className={styles.primaryButton}>Explore lessons</Link>
          <span className={styles.smallNote}>Browse freely. Sign in to start a lesson.</span>
        </div>
      </section>
    </div>
    <div className={styles.creamSection}>
      <section className={`${styles.container} ${styles.productSection}`} aria-labelledby="lesson-title">
        <div className={styles.sectionCopy} data-reveal>
          <span className={styles.sectionLabel}>Interactive lessons</span>
          <h2 id="lesson-title">Practice in<br />the calculator</h2>
          <p>Enter equations, explore the graph, and check your answer inside each lesson.</p>
          <p>Hints and explanations help you understand a step before moving on.</p>
          <Link href="/learn" className={styles.textLink}>Browse Desmos lessons <ArrowRight size={18} /></Link>
        </div>
        <figure className={styles.screenshot} data-reveal>
          <Image src="/images/landing/desmos-lesson.webp" width={1320} height={1159} sizes="(max-width: 900px) 92vw, 58vw" alt="A graphing lesson entering 3x plus 5 equals 20 directly into Desmos, which draws the solution line at x equals 5" />
          <figcaption>Inside the Graphing equations lesson</figcaption>
        </figure>
      </section>
    </div>
    <div className={styles.darkSection}>
      <section className={`${styles.container} ${styles.productSection} ${styles.visualFirst}`} aria-labelledby="tutor-title">
        <figure className={styles.screenshot} data-reveal>
          <Image src="/images/landing/ai-tutor-bubble.webp" width={1245} height={1227} sizes="(max-width: 900px) 92vw, 58vw" alt="A sample AI Tutor reply explaining why a bracket regression uses both roots to fit two unknown values" />
          <figcaption>Sample conversation in the AI Tutor</figcaption>
        </figure>
        <div className={styles.sectionCopy} data-reveal>
          <span className={styles.sectionLabel}>AI Tutor</span>
          <h2 id="tutor-title">Ask about<br />the step you’re on</h2>
          <p>Select Ask AI beside a calculator entry, or highlight the part you want explained.</p>
          <p>The tutor uses the question and selected step to explain why the method works.</p>
          <Link href="/solve" className={styles.primaryButton}>Open solver</Link>
        </div>
      </section>
    </div>
    <div className={styles.creamSection}>
      <div className={`${styles.container} ${styles.guideSection}`} data-reveal><PublicGuides /></div>
      <section className={`${styles.container} ${styles.faq}`} id="questions" aria-labelledby="faq-title">
        <div data-reveal><h2 id="faq-title">Questions?</h2><Link href="/faq" className={styles.textLink}>View all FAQs <ArrowRight size={17} /></Link></div>
        <QuestionList questions={LANDING_QUESTIONS} />
      </section>
    </div>
    <div className={styles.darkSection}>
      <section className={`${styles.container} ${styles.finalCta}`} aria-labelledby="last-title" data-reveal>
        <h2 id="last-title">Try SolvePlot for free</h2>
        <Link href="/solve" className={styles.primaryButton}>Open solver</Link>
      </section>
      <div className={`${styles.container} ${styles.footer}`}><LandingFooter /></div>
    </div>
  </LandingPrototype>;
}
