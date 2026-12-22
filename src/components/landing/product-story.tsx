import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { ProductExample } from "./product-example";
import { QuestionList } from "./question-list";
import { LANDING_QUESTIONS } from "./questions";
import { ExampleTutor } from "./example-tutor";
import { ProductMemory } from "./product-memory";

export function ProductStory() {
  return <>
    <section className="coastal-section" id="example" aria-labelledby="example-title">
      <div className="story-heading"><h2 id="example-title">From the question<br />to the calculator</h2><p>{BRAND.name} looks for a useful Desmos technique, then shows the entries and how to read the answer. Here is one complete example.</p></div>
      <ProductExample />
    </section>
    <section className="coastal-section understand-section" id="understand" aria-labelledby="understand-title">
      <div><h2 id="understand-title">Ask about the step<br />that lost you</h2><p>Select a sentence in your solution and ask AI Tutor. On your phone, tap “Explain this step.” Add your own question if you need something more specific.</p><p>You can keep working in the calculator while you read the explanation.</p></div>
      <ExampleTutor />
    </section>
    <section className="coastal-section keep-section" aria-labelledby="keep-title">
      <div><h2 id="keep-title">Keep a useful technique<br />for the next question</h2><p>History keeps the complete solution. Saved tricks keeps the method and its calculator entries, so you can recognize when to use it again.</p></div>
      <ProductMemory />
    </section>
    <section className="landing-faq refined-faq" id="questions" aria-labelledby="faq-title"><div className="faq-intro"><h2 id="faq-title">Before you start</h2><p>Questions about using {BRAND.name}</p><Link href="/faq" className="faq-page-link">All questions <ArrowRight size={16} /></Link></div><QuestionList questions={LANDING_QUESTIONS} /></section>
    <section className="coastal-final"><h2>Bring the question<br />you’re working on</h2><p>Create an account to upload a screenshot and open your workspace</p><Link className="coastal-primary" href="/login?mode=signup&next=%2Fsolve">Create an account <ArrowRight size={17} /></Link></section>
  </>;
}
