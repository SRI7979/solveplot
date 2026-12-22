import Image from "next/image";
import Link from "next/link";
import katex from "katex";
import { ListChecks } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { LANDING_COUNTS } from "./landing-catalog";
import { LandingMobileMenu, LandingResources, LandingVideo, LearnPaths } from "./landing-interactions";

const LANDING_SUPPORT_HREF = "mailto:solveplotsupport@gmail.com";

function LandingMath({ latex }: { latex: string }) {
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { throwOnError: true, output: "htmlAndMathml" }) }} />;
}

export function LandingHero() {
  return <>
<svg width={0} height={0} style={{ position: "absolute" }} aria-hidden={"true"}>
<defs>
<pattern id={"grid-minor"} width={16} height={16} patternUnits={"userSpaceOnUse"}><path d={"M16 0H0V16"} fill={"none"} stroke={"#eef1f4"} strokeWidth={"1"}></path></pattern>
<pattern id={"grid-major"} width={64} height={64} patternUnits={"userSpaceOnUse"}><rect width={64} height={64} fill={"url(#grid-minor)"}></rect><path d={"M64 0H0V64"} fill={"none"} stroke={"#dde3e9"} strokeWidth={"1"}></path></pattern>
</defs>
</svg><header className={"hero"}>
<div className={"hero-sky"} aria-hidden={"true"}></div>
<nav className={"nav"} aria-label="Main navigation">
<Link className={"brand"} href={"/"} aria-label="SolvePlot home" prefetch={false}><Image src={"/landing/logo.svg"} alt={""} width={34} height={34} unoptimized={true} /><span>{"SolvePlot"}</span></Link>
<div className={"nav-links nav-glass"}>
<a href={"#solver"}>{"Solver"}</a>
<a href={"#learn"}>{"Learn"}</a>
<a href={"#question-bank"}>{"Question bank"}</a>
<a href={"#tutor"}>{"AI Tutor"}</a>
<LandingResources />
</div>
<div className={"nav-actions"}>
<Link className={"nav-login"} href={"/login"} prefetch={false}>{"Log in"}</Link>
<Link className={"btn btn-raised-light btn-sm"} href={"/solve"} prefetch={false}>{"Open solver "}<span className={"fly ne"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M7 17 17 7M7 7h10v10"}></path></svg></span></Link>
<LandingMobileMenu />
</div>
</nav>
<div className={"hero-copy"}>
<h1>{"Solve SAT Math"}<br /><em>{"with Desmos"}</em></h1>
<p>{"Upload or type an SAT Math question. See what to enter in Desmos, where to click, and how to read the answer. Compare with an algebra explanation when you need it."}</p>
<div className={"hero-actions"}>
<Link className={"btn btn-raised-light"} href={"/solve"} prefetch={false}>{"Try SolvePlot Free "}<span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
</div>
<div className={"hero-note"}><strong>{"Completely free"}</strong><span className={"divider"}></span><span>{"Browse before signing in"}</span></div>
</div>

<div className={"collage"} aria-hidden={"true"}>
<div className={"collage-panel"}>
<div className={"stage"}>

<div className={"card shot-card c-problem"}><Image className={"shot"} src={"/landing/shots/hero-problem.webp"} width={874} height={354} alt={""} draggable={false} unoptimized={true} loading={"eager"} /></div>
<div className={"card shot-card c-calc glow"}><Image className={"shot"} src={"/landing/shots/hero-calculator.webp"} width={1378} height={1000} alt={""} draggable={false} unoptimized={true} loading={"eager"} /></div>
<div className={"card shot-card c-lesson"}><Image className={"shot"} src={"/landing/shots/hero-lesson.webp"} width={700} height={612} alt={""} draggable={false} unoptimized={true} loading={"eager"} /></div>
<div className={"card shot-card c-stat"}><Image className={"shot"} src={"/landing/shots/hero-stat.webp"} width={734} height={344} alt={""} draggable={false} unoptimized={true} loading={"eager"} /></div>
<div className={"card shot-card c-answer"}><Image className={"shot"} src={"/landing/shots/hero-answer.webp"} width={866} height={158} alt={""} draggable={false} unoptimized={true} loading={"eager"} /></div>
<div className={"cursor"}><svg viewBox={"0 0 24 24"}><path d={"M3 2l18 8-8 3-3 8z"} fill={"#0f1720"} stroke={"#fff"} strokeWidth={"1.5"} strokeLinejoin={"round"}></path></svg></div>
</div>
</div>
</div>
</header>
</>;
}

export function LandingFacts() {
  return <>
<section className={"facts"} aria-label={"SolvePlot at a glance"}>
<div className={"fact"}><small>{"What it costs"}</small><strong>{"Free"}</strong><p>{"No subscription and nothing to pay"}</p></div>
<div className={"fact"}><small>{"Learn page"}</small><strong>{LANDING_COUNTS.total}{" lessons"}</strong><p>{"Desmos skills and SAT math, with checkpoints"}</p></div>
<div className={"fact"}><small>{"Every solution"}</small><strong>{"Run in Desmos"}</strong><p>{"Each line is tested in the calculator before you see it"}</p></div>
<div className={"fact"}><small>{"No account needed"}</small><strong>{LANDING_COUNTS.guides}{" guides"}</strong><p>{"Open any of them and start reading"}</p></div>
</section>
</>;
}

export function LandingHow() {
  return <>
<section className={"how"}>
<h2 className={"serif center"}>{"Solve it, see it, "}<span className={"accent-underline"}>{"learn the trick"}</span></h2>
<div className={"steps"}>
<article className={"step"}>
<div className={"step-visual"}>
<div className={"shot-frame step-shot"}><Image className={"shot"} src={"/landing/shots/step-upload.webp"} width={1160} height={908} alt={"The SolvePlot solver's upload screen with Image and Type a problem tabs"} draggable={false} unoptimized={true} /></div>
</div>
<div className={"step-copy"}><span className={"step-num"}>{"01"}</span><h3>{"Upload or type a question"}</h3><p>{"Paste a screenshot from Bluebook practice or type the problem with its answer choices."}</p></div>
</article>
<article className={"step"}>
<div className={"step-visual"}>
<div className={"shot-frame step-shot"}><Image className={"shot"} src={"/landing/shots/step-solution.webp"} width={858} height={1160} alt={"A SolvePlot solution: answer 248, choice C, solved by bracket regression"} draggable={false} unoptimized={true} /></div>
</div>
<div className={"step-copy"}><span className={"step-num"}>{"02"}</span><h3>{"Get the Desmos solution"}</h3><p>{"SolvePlot fills the calculator and explains every line, what to click, and where to read the answer."}</p></div>
</article>
<article className={"step"}>
<div className={"step-visual"}>
<div className={"shot-frame step-shot"}><Image className={"shot"} src={"/landing/shots/step-learn.webp"} width={1132} height={884} alt={"SolvePlot's Learn page with the Calculator basics lessons"} draggable={false} unoptimized={true} /></div>
</div>
<div className={"step-copy"}><span className={"step-num"}>{"03"}</span><h3>{"Practice the trick"}</h3><p>{"Save the method, then learn the same Desmos skill in a short lesson with a checkpoint."}</p></div>
</article>
</div>
</section>
</>;
}

export function LandingSolver() {
  return <>
<section className={"feature"} id={"solver"}>
<div className={"feature-head"}>
<div>
<div className={"label"}><Image src={"/landing/logo.svg"} alt={""} width={32} height={32} unoptimized={true} />{"Solver"}</div>
<h2>{"Get the Desmos method,"}<br />{" line by line"}</h2>
<Link className={"btn btn-dark"} href={"/solve"} prefetch={false}>{"Open solver "}<span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
</div>
<p className={"lede"}>{"The calculator entries and their explanations appear together. Every line is checked in a hidden Desmos calculator first, and the math way is one tap away when you want it."}</p>
</div>

<div className={"video-frame"}>
<LandingVideo kind="solver" />
</div>
</section>
</>;
}

export function LandingTutor() {
  return <>
<section className={"feature alt"} id={"tutor"}>
<div className={"split"}>
<div className={"split-visual tint-violet"}>
<div className={"tutor"}>
<div className={"tutor-line"}>
<div className={"ws-line-top"}><span className={"ln big"}>{"2"}</span><div><small>{"Type"}</small><strong>{"Enter line 2"}</strong></div><span className={"chip-btn on"}>{"\u2726 Ask AI"}</span></div>
<div className={"ws-math sm"}><LandingMath latex={"\\left[\\frac{a+\\sqrt b}{6},\\frac{a-\\sqrt b}{6}\\right]\\sim[5.20526,0.128073]"} /></div>
</div>
<div className={"tutor-pop"}>
<div className={"pop-head"}><span>{"About calculator line 2"}</span><span className={"x"}>{"\u2715"}</span></div>
<p>{"The "}<LandingMath latex={"\\sim"} />{" sign tells Desmos to find values of "}<LandingMath latex={"a"} />{" and "}<LandingMath latex={"b"} />{" that make the two lists match. There are two unknowns, so both roots are needed."}</p>
<div className={"pop-eq"}><LandingMath latex={"a\\approx16,\\quad b\\approx232"} /></div>
<div className={"pop-actions"}><span className={"chip-btn"}>{"Practice problem"}</span></div>
<div className={"pop-input"}><span>{"Ask another question about this line\u2026"}</span><span className={"send"}>{"\u2191"}</span></div>
</div>
</div>
</div>
<div className={"split-copy"}>
<div className={"label"}><span className={"label-icon violet"}>{"\u2726"}</span>{"AI Tutor"}</div>
<h2>{"Ask about any individual line,"}<br />{" not just the whole problem"}</h2>
<p>{"Choose "}<b>{"Ask AI"}</b>{" next to a calculator entry, or highlight part of the explanation. The tutor explains that exact step and can give you a practice problem that uses it."}</p>
<Link className={"text-link"} href={"/solve"} prefetch={false}>{"See the tutor on a sample "}<span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
</div>
</div>
</section>
</>;
}

export function LandingLearn() {
  return <>
<section className="learn" id="learn">
<div className={"label center"}><span className={"label-icon green"}>{"\u2756"}</span>{"Learn"}</div>
<h2 className={"serif center learn-heading"}>{"Learn Desmos "}<em>{"one skill"}</em>{" "}<span className={"accent-underline green"}>{"at a time"}</span></h2>
<p className={"center sub"}>{"Short lessons with editable calculators and checks throughout. Finish a unit, then take a four-question checkpoint."}</p>
<LearnPaths desmosTopics={<div className={"learn-topics"}>
<div className={"topics-head"}><h3>{"Desmos skills"}</h3><small>{"12 lessons \u00b7 3 checkpoints"}</small></div>
<div className={"levels"}>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"1"}</span>{"Beginner "}<small>{"Calculator basics"}</small></div>
<ul><li className={"done"}>{"Introduction to Desmos"}</li><li className={"done"}>{"Graphing equations"}</li><li className={"done"}>{"Tables"}</li><li>{"Intersections and intercepts"}</li></ul>
</div>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"2"}</span>{"Intermediate "}<small>{"Graphs and data"}</small></div>
<ul><li>{"Sliders"}</li><li>{"Lists"}</li><li>{"Regression"}</li><li>{"Functions and transformations"}</li><li>{"Restrictions"}</li><li>{"Answer-choice testing"}</li></ul>
</div>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"3"}</span>{"Advanced "}<small>{"Fitting several conditions"}</small></div>
<ul><li>{"Advanced and bracket regression"}</li><li>{"Advanced Desmos shortcuts"}</li></ul>
</div>
</div>
</div>} satTopics={<div className={"learn-topics"}>
<div className={"topics-head"}><h3>{"SAT math topics"}</h3><small>{"12 lessons \u00b7 4 checkpoints"}</small></div>
<div className={"levels"}>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"1"}</span>{"Algebra "}<small>{"3 lessons"}</small></div>
<ul><li className={"done"}>{"Linear equations"}</li><li className={"done"}>{"Linear functions"}</li><li>{"Systems of equations"}</li></ul>
</div>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"2"}</span>{"Advanced math "}<small>{"4 lessons"}</small></div>
<ul><li>{"Quadratics"}</li><li>{"Polynomials"}</li><li>{"Exponents and radicals"}</li><li>{"Nonlinear functions"}</li></ul>
</div>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"3"}</span>{"Problem solving and data "}<small>{"2 lessons"}</small></div>
<ul><li>{"Ratios and percentages"}</li><li>{"Statistics and data analysis"}</li></ul>
</div>
<div className={"level"}>
<div className={"level-name"}><span className={"lv"}>{"4"}</span>{"Geometry and trigonometry "}<small>{"3 lessons"}</small></div>
<ul><li>{"Geometry"}</li><li>{"Circles"}</li><li>{"Trigonometry"}</li></ul>
</div>
</div>
</div>}> <div className={"learn-catalog shot-frame"}>
<Image className={"shot wide"} src={"/landing/shots/learn-lessons.webp"} width={2200} height={644} alt={"Calculator basics lessons: Introduction to Desmos, Graphing equations, and Tables"} draggable={false} unoptimized={true} />
<Image className={"shot wide"} src={"/landing/shots/learn-checkpoint.webp"} width={2200} height={186} alt={"Beginner checkpoint, 4 questions"} draggable={false} unoptimized={true} />
</div><div className={"sat-strip"}>
<div className={"sat-copy"}><h3>{"SAT math topics with Desmos"}</h3><p>{"A second path covers 12 SAT topics, from linear equations to trigonometry, each solved with the calculator."}</p></div>
<div className={"sat-chips"}><span>{"Linear equations"}</span><span>{"Systems of equations"}</span><span>{"Quadratics"}</span><span>{"Polynomials"}</span><span>{"Exponents and radicals"}</span><span>{"Nonlinear functions"}</span><span>{"Ratios and percentages"}</span><span>{"Statistics"}</span><span>{"Geometry"}</span><span>{"Circles"}</span><span>{"Trigonometry"}</span><span>{"Linear functions"}</span></div>
</div></LearnPaths></section>
</>;
}

export function LandingQuestionBank() {
  const bank = LANDING_COUNTS.bank;
  return <>
<section className={"feature alt"} id={"question-bank"}>
<div className={"feature-head"}>
<div>
<div className={"label"}><span className={"label-icon blue"}><ListChecks size={18} strokeWidth={2.2} aria-hidden={"true"} /></span>{"Question bank"}</div>
<h2>{"Practice every skill,"}<br />{" see it the Desmos way"}</h2>
<Link className={"btn btn-dark"} href={"/question-bank"} prefetch={false}>{"Open question bank "}<span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
</div>
<p className={"lede"}>{`${bank.questions} original questions across ${bank.skills} skills and four SAT Math domains. Check your answer as you go, then open the Desmos solution to see what to enter and where to read the result.`}</p>
</div>

<div className={"video-frame bank-frame"}>
<div className={"bank-demo"}>
<picture>
<source media={"(max-width: 600px)"} srcSet={"/landing/shots/bank-catalog-phone.webp"} />
<img src={"/landing/shots/bank-catalog.webp"} width={4560} height={2850} alt={"The SolvePlot question bank in dark mode with Algebra and Problem-solving & data selected, and sample progress shown on each topic card"} loading={"lazy"} decoding={"async"} draggable={false} />
</picture>
</div>
</div>

<div className={"bento bank-bento"}>
<div className={"tile bank-wide"}>
<div className={"tile-ui shot-frame"}><Image className={"shot"} src={"/landing/shots/bank-practice.webp"} width={3840} height={2400} alt={"A practice question with one wrong choice marked and explained, another choice crossed out, and the Hint, Ask AI and Solution buttons along the bottom"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"Practice like test day"}</h3><p>{"Check answers, cross out choices, and mark questions to revisit, with the calculator, reference sheet, notes and highlighter in reach."}</p></div>
</div>
<div className={"tile bank-tall"}>
<div className={"tile-ui shot-frame"}><Image className={"shot"} src={"/landing/shots/bank-solution.webp"} width={1704} height={4170} alt={"The solution panel for a ticket-pricing question: the answer, the idea, the math required, the two Desmos lines to enter, and where to read the result"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"The Desmos way, step by step"}</h3><p>{"See the idea, the exact lines to enter, and where to read the answer. If Desmos offers no real shortcut, the solution says so."}</p></div>
</div>
<div className={"tile"}>
<div className={"tile-ui shot-frame"}><Image className={"shot"} src={"/landing/shots/bank-navigator.webp"} width={1740} height={1305} alt={"The question navigator for a 24-question set, with correct, incorrect and marked-for-review questions highlighted"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"Jump to any question"}</h3><p>{"See what you answered, missed or marked for review, and go straight back to it."}</p></div>
</div>
<div className={"tile"}>
<div className={"tile-ui shot-frame"}><Image className={"shot"} src={"/landing/shots/bank-progress.webp"} width={3204} height={2403} alt={"Question analytics showing questions attempted, first-try accuracy, questions marked for review, a study streak and a seven-day activity chart, using sample practice data"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"See what you have practiced"}</h3><p>{"Follow first-try accuracy, your study streak and the questions you marked. Shown with sample data."}</p></div>
</div>
</div>

<div className={"sat-strip bank-strip"}>
<div className={"sat-copy"}><h3>{"Four domains, three difficulty levels"}</h3><p>{"Try one question without an account. Sign in to practice the full set."}</p></div>
<div className={"sat-chips"}>{bank.domains.map(domain => <span key={domain.label}>{domain.label}{" \u00b7 "}{domain.count}</span>)}{bank.difficulties.map(level => <span key={level.label}>{level.label}{" \u00b7 "}{level.count}</span>)}</div>
</div>
</section>
</>;
}

export function LandingHistory() {
  return <>
<section className={"feature"} id={"history"}>
<div className={"feature-head"}>
<div>
<div className={"label"}><span className={"label-icon amber"}>{"\u21ba"}</span>{"History and Saved tricks"}</div>
<h2>{"Keep every trick"}<br />{" you learn"}</h2>
</div>
<p className={"lede"}>{"Every question you solve is saved to History. Save the methods you want to remember, then search them by name before your next practice test."}</p>
</div>

<div className={"bento"}>
<div className={"tile big"}>
<div className={"tile-ui shot-frame"}><Image className={"shot hist-shot"} src={"/landing/shots/history.webp"} width={1548} height={1532} alt={"The History page: 20 saved problems, each with its answer and a View solution link"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"Your questions, all in one place"}</h3><p>{"Reopen any solve with its calculator lines and explanation."}</p></div>
</div>
<div className={"tile"}>
<div className={"tile-ui shot-frame"}><Image className={"shot saved-shot"} src={"/landing/shots/saved-trick.webp"} width={1059} height={575} alt={"A saved Identity regression trick with its answer, 18"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"Saved tricks"}</h3><p>{"Keep a method and its exact calculator entries."}</p></div>
</div>
<div className={"tile"}>
<div className={"tile-ui shot-frame"}><Image className={"shot search-shot"} src={"/landing/shots/trick-search.webp"} width={1088} height={861} alt={"Searching saved tricks for \"facto\" finds the Factoring trick, opened to its question and answer"} draggable={false} unoptimized={true} /></div>
<div className={"tile-copy"}><h3>{"Find a trick fast"}</h3><p>{"Search your tricks by name or by what they do."}</p></div>
</div>
</div>
</section>
</>;
}

export function LandingGuides() {
  return <>
<section className={"feature alt"} id={"guides"}>
<div className={"feature-head"}>
<div>
<div className={"label"}><span className={"label-icon pink"}>{"\u274f"}</span>{"Guides"}</div>
<h2>{"Worked Desmos guides,"}<br />{" open to everyone"}</h2>
</div>
<p className={"lede"}>{"Read four SAT Math guides without signing in. Each one shows how to choose a method and check it."}</p>
</div>
<div className={"guides"}>
<Link className={"guide"} href={"/guides/desmos-sat"} prefetch={false}><div className={"guide-art a1"}><svg viewBox={"0 0 160 90"}><rect width={160} height={90} fill={"url(#grid-minor)"}></rect><path d={"M10 80 L150 12"} stroke={"#169ed5"} strokeWidth={"3"}></path><path d={"M10 20 L150 70"} stroke={"#8a5ce6"} strokeWidth={"3"}></path><circle cx={"90"} cy={"49"} r={"5"} fill={"#0f1720"}></circle></svg></div><h3>{"How to use Desmos on the SAT"}</h3><p>{"Choose a method and check your answer"}</p><span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
<Link className={"guide"} href={"/guides/systems-of-equations"} prefetch={false}><div className={"guide-art a2"}><svg viewBox={"0 0 160 90"}><rect width={160} height={90} fill={"url(#grid-minor)"}></rect><path d={"M10 70 L150 30"} stroke={"#229b6b"} strokeWidth={"3"}></path><path d={"M10 30 L150 80"} stroke={"#e78a29"} strokeWidth={"3"}></path><circle cx={"68"} cy={"53"} r={"5"} fill={"#0f1720"}></circle></svg></div><h3>{"Systems of equations"}</h3><p>{"Find the point that satisfies both equations"}</p><span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
<Link className={"guide"} href={"/guides/regression"} prefetch={false}><div className={"guide-art a3"}><svg viewBox={"0 0 160 90"}><rect width={160} height={90} fill={"url(#grid-minor)"}></rect><path d={"M8 82 C 50 80, 80 60, 100 40 S 140 10, 152 6"} fill={"none"} stroke={"#e78a29"} strokeWidth={"3"}></path><g fill={"#169ed5"}><circle cx={"40"} cy={"76"} r={"4"}></circle><circle cx={"100"} cy={"40"} r={"4"}></circle><circle cx={"138"} cy={"14"} r={"4"}></circle></g></svg></div><h3>{"Regression"}</h3><p>{"Fit unknown values from given data"}</p><span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
<Link className={"guide"} href={"/guides/quadratics"} prefetch={false}><div className={"guide-art a4"}><svg viewBox={"0 0 160 90"}><rect width={160} height={90} fill={"url(#grid-minor)"}></rect><path d={"M20 8 Q 80 150 140 8"} fill={"none"} stroke={"#8a5ce6"} strokeWidth={"3"}></path><path d={"M0 60H160"} stroke={"#9aa4ae"}></path><g fill={"#fff"} stroke={"#8a5ce6"} strokeWidth={"3"}><circle cx={"45"} cy={"60"} r={"4"}></circle><circle cx={"115"} cy={"60"} r={"4"}></circle></g></svg></div><h3>{"Quadratic equations"}</h3><p>{"Read roots from a graph and check them"}</p><span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
</div>
</section>
</>;
}

export function LandingFaq() {
  return <>
<section className={"faq"} id={"faq"}>
<div className={"faq-side"}>
<h2 className={"serif"}>{"Frequently asked "}<em>{"questions"}</em></h2>
<p>{"Still stuck? Email "}<a href={LANDING_SUPPORT_HREF}>{"support"}</a>{"."}</p>
</div>
<div className={"faq-list"}>
<details open><summary>{"What does SolvePlot do?"}</summary><p>{"Upload or type an SAT Math question. SolvePlot fills the Desmos calculator and explains what to enter, what to click, and where to find the answer."}</p></details>
<details><summary>{"Is SolvePlot free?"}</summary><p>{"Yes. The solver, lessons, AI Tutor, and saved tricks are all free, with no subscription or payment required. Usage limits apply to solves and AI Tutor requests."}</p></details>
<details><summary>{"Do I need an account?"}</summary><p>{"You can explore the workspace, view the sample solution, and browse the lesson catalog without an account. Sign in with Google or email to solve a question, open a lesson, or take a checkpoint."}</p></details>
<details><summary>{"How is the recommended method chosen?"}</summary><p>{"SolvePlot looks for a short Desmos method using graphs, regressions, or lists. If a step needs work outside the calculator, the explanation tells you what to do."}</p></details>
<details><summary>{"How are solutions checked?"}</summary><p>{"Calculator entries are tested in a separate Desmos instance before they are shown, and numeric results are compared with the proposed answer where possible."}</p></details>
<details><summary>{"Is SolvePlot made by Desmos?"}</summary><p>{"No. SolvePlot is an independent project that embeds the Desmos graphing calculator. It is not affiliated with or endorsed by Desmos."}</p></details>
</div>
</section>
</>;
}

export function LandingClosing() {
  return <>
<section className={"closing"}>
<div className={"closing-band"}>
<h2>{"Try "}<em>{"SolvePlot"}</em></h2>
<p>{"Upload your next SAT Math question and see the Desmos solution."}</p>
<Link className={"btn btn-raised-light"} href={"/solve"} prefetch={false}>{"Open solver "}<span className={"fly"} aria-hidden={"true"}><svg viewBox={"0 0 24 24"}><path d={"M5 12h14M12 5l7 7-7 7"}></path></svg></span></Link>
<div className={"hero-note"}><strong>{"Completely free"}</strong><span className={"divider"}></span><span>{"Browse before signing in"}</span></div>
</div>
</section>
</>;
}

export function LandingFooter() {
  return <>
<footer className={"footer"}>
<div className={"footer-top"}>
<div className={"footer-brand"}>
<Link className={"brand dark"} href={"/"} prefetch={false}><Image src={"/landing/logo.svg"} alt={""} width={32} height={32} unoptimized={true} /><span>{"SolvePlot"}</span></Link>
<p>{"Solve SAT Math with Desmos."}</p>
<div className={"socials"}>
<a href={BRAND.socialProfiles[0].href} aria-label={"Instagram"} target={"_blank"} rel={"noopener noreferrer"}><svg viewBox={"0 0 24 24"}><rect x={"3"} y={"3"} width={18} height={18} rx={"5"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}></rect><circle cx={"12"} cy={"12"} r={"4"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}></circle><circle cx={"17.3"} cy={"6.7"} r={"1.2"} fill={"currentColor"}></circle></svg></a>
<a href={BRAND.socialProfiles[1].href} aria-label={"YouTube"} target={"_blank"} rel={"noopener noreferrer"}><svg viewBox={"0 0 24 24"}><rect x={"2.5"} y={"5.5"} width={19} height={13} rx={"4"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}></rect><path d={"M10 9.2v5.6l4.8-2.8z"} fill={"currentColor"}></path></svg></a>
<a href={BRAND.socialProfiles[2].href} aria-label={"TikTok"} target={"_blank"} rel={"noopener noreferrer"}><svg viewBox={"0 0 24 24"}><path d={"M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"} strokeLinecap={"round"}></path></svg></a>
</div>
</div>
<div className={"footer-col"}><h3>{"Product"}</h3><Link href={"/solve"} prefetch={false}>{"Solver"}</Link><Link href={"/learn"} prefetch={false}>{"Learn"}</Link><Link href={"/question-bank"} prefetch={false}>{"Question bank"}</Link><Link href={"/history"} prefetch={false}>{"History"}</Link><Link href={"/tricks"} prefetch={false}>{"Saved tricks"}</Link></div>
<div className={"footer-col"}><h3>{"Resources"}</h3><Link href={"/guides"} prefetch={false}>{"Guides"}</Link><Link href={"/updates"} prefetch={false}>{"Updates"}</Link><Link href={"/faq"} prefetch={false}>{"FAQ"}</Link><a href={"https://www.desmos.com/calculator"} target={"_blank"} rel={"noopener noreferrer"}>{"Desmos calculator \u2197"}</a><a href={LANDING_SUPPORT_HREF}>{"Support"}</a></div>
<div className={"footer-col"}><h3>{"Project"}</h3><Link href={"/privacy"} prefetch={false}>{"Privacy Policy"}</Link><Link href={"/terms"} prefetch={false}>{"Terms of Use"}</Link><a href={"#project-notices"}>{"Attribution"}</a></div>
</div>
<div className="attribution" id="project-notices"><details><summary>Attribution &amp; third-party licenses </summary><p>{BRAND.name} is independent of Desmos. Desmos retains ownership of its calculator and trademarks. Open-source software used here includes <a href="https://github.com/facebook/react/blob/main/LICENSE">React (MIT)</a>, <a href="https://github.com/vercel/next.js/blob/canary/license.md">Next.js (MIT)</a>, <a href="https://github.com/KaTeX/KaTeX/blob/main/LICENSE">KaTeX (MIT)</a>, and <a href="https://lucide.dev/license">Lucide (ISC)</a>. Their respective licenses apply.</p></details></div><div className={"footer-bottom"}><span>{"\u00a9 2026 SolvePlot"}</span><span>{"Independent project \u00b7 Not affiliated with Desmos"}</span></div>
</footer>
</>;
}

