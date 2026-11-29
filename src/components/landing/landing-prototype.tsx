"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { AutoSolveFilm } from "./auto-solve-film";
import styles from "./landing-prototype.module.css";

export function LandingPrototype({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = root.querySelectorAll<HTMLElement>("[data-reveal]");
    let observer: IntersectionObserver | undefined;
    const configure = () => {
      observer?.disconnect();
      if (motion.matches) {
        delete root.dataset.motionReady;
        return;
      }
      elements.forEach(element => {
        if (element.getBoundingClientRect().top < window.innerHeight) element.dataset.revealed = "true";
      });
      root.dataset.motionReady = "true";
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = "true";
            observer?.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      elements.forEach(element => observer?.observe(element));
    };
    configure();
    motion.addEventListener("change", configure);
    return () => { observer?.disconnect(); motion.removeEventListener("change", configure); };
  }, []);

  return <div className={styles.page} ref={page} id="top">
    <a href="#landing-main" className={styles.skipLink}>Skip to content</a>
      <header className={styles.header} onKeyDown={event => {
        if (event.key === "Escape" && menuOpen) {
          setMenuOpen(false);
          document.getElementById("landing-menu-toggle")?.focus();
        }
      }}>
        <Link href="/" className={styles.logo} aria-label={`${BRAND.name} home`}>
          <Image src="/icon.svg" alt="" width={34} height={34} />{BRAND.wordmark}
        </Link>
        <nav id="landing-navigation" className={styles.navigation} aria-label="Main navigation" data-open={menuOpen}>
          <a href="#preview" onClick={() => setMenuOpen(false)}>How it works</a>
          <Link href="/learn">Learn</Link><Link href="/guides">Guides</Link><Link href="/updates">Updates</Link>
        </nav>
        <div className={styles.headerActions}>
          <Link href="/login" className={styles.signIn}>Sign in</Link>
          <button id="landing-menu-toggle" type="button" className={styles.menuButton} aria-controls="landing-navigation" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>
    <main id="landing-main">
    <section className={styles.heroScenery}>
      <Image className={styles.coast} src="/images/solveplot-starlit-coast.webp" alt="" fill sizes="100vw" priority />
      <div className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>Solve SAT math<br />with Desmos</h1>
          <p>Upload a question. Get the calculator entries, the answer, and an explanation of each step.</p>
          <div className={styles.heroActions}>
            <Link href="/solve" className={styles.primaryButton}>Try a free sample</Link>
            <Link href="/solve" className={styles.secondaryButton}>Upload a question</Link>
          </div>
          <p className={styles.heroNote}>Completely free. No account needed for the sample.</p>
        </div>
        <div className={styles.demoStage} id="preview"><AutoSolveFilm /></div>
      </div>
    </section>
    {children}</main>
  </div>;
}
