import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import DesmoLogo from '@/components/desmo-logo'
import { ProductFilm } from './product-film'
import { ProductStory } from './product-story'
import { LandingFooter } from './landing-details'
import './landing-reset.css'
import './landing.css'
import './landing-refinements.css'
import './landing-editorial.css'
import './coastal-landing.css'

export const SIGNUP_URL = '/login?mode=signup&next=%2Fsolve'

export function Landing() {
  return <div className="desmo-landing coastal-landing" id="top">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <section className="coastal-hero">
      <Image className="coastal-art" src="/images/desmo-starlit-coast.webp" fill sizes="100vw" priority alt="" />
      <header className="coastal-nav">
        <div className="coastal-brand"><DesmoLogo /></div>
        <nav aria-label="Main navigation"><a href="#example">The example</a><a href="#understand">How it helps</a><a href="#questions">Questions</a></nav>
        <Link className="coastal-login" href="/login">Log in <ArrowRight size={16} /></Link>
      </header>
      <main id="main-content" className="hero-composition">
        <div className="hero-copy">
          <h1>Learn how to solve SAT Math <em>with Desmos</em></h1>
          <p>Upload a question to see what to enter, what to click, and how to read the result. Ask about any step that doesn’t make sense.</p>
          <div className="coastal-actions"><Link className="coastal-primary" href={SIGNUP_URL}>Create an account <ArrowRight size={17} /></Link><a className="coastal-secondary" href="#example">Explore the example</a></div>
        </div>
        <div className="mobile-coast" aria-hidden="true" />
        <ProductFilm />
      </main>
      <p className="hero-caption">A question, a method, and a calculator you can use</p>
    </section>
    <div className="landing-content coastal-content"><ProductStory /><LandingFooter /></div>
  </div>
}
