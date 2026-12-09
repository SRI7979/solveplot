import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { DM_Sans, Newsreader } from "next/font/google";
import { LandingMediaGuard } from "./landing-interactions";
import { LandingHero, LandingFacts, LandingHow, LandingSolver, LandingTutor, LandingLearn, LandingQuestionBank, LandingHistory, LandingGuides, LandingFaq, LandingClosing, LandingFooter } from "./landing-sections";
import styles from "./landing-mock.module.css";

const sans = DM_Sans({ subsets: ["latin"], weight: "variable", axes: ["opsz"], variable: "--landing-dm-sans", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], weight: "variable", axes: ["opsz"], style: ["normal", "italic"], variable: "--landing-newsreader", display: "swap" });

export function Landing() {
  return <LandingMediaGuard className={`${styles.root} ${sans.variable} ${serif.variable}`}>
    <Link className={styles.predictionNotice} href="/practice-tests" prefetch={false}><ClipboardList size={15} aria-hidden="true" /><strong>SAT Math practice tests are here</strong><span>View tests <ArrowRight size={14} aria-hidden="true" /></span></Link>
    <LandingHero />
    <main>
      <LandingFacts /><LandingHow /><LandingSolver /><LandingTutor /><LandingLearn />
      <LandingQuestionBank /><LandingHistory /><LandingGuides /><LandingFaq /><LandingClosing />
    </main>
    <LandingFooter />
  </LandingMediaGuard>;
}
