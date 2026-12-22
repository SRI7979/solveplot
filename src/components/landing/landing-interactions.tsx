"use client";

import Link from "next/link";
import { BookOpen, CircleHelp, History, ListChecks, LogIn, MessageCircle, Newspaper, ScanLine } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent, type KeyboardEvent } from "react";
import { NavigationGlass } from "./navigation-glass";

export function LandingNavigation() {
  const nav = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = nav.current;
    const glass = bubble.current;
    if (!bar || !glass) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hovered: HTMLElement | null = null;
    let alive = true;
    let visible = false;
    let frame = 0;
    let lastTime = 0;
    let center = 0;
    let width = 0;
    let targetCenter = 0;
    let targetWidth = 0;
    let velocity = 0;
    let widthVelocity = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    };
    const paint = () => {
      // A moving bubble stretches slightly, then relaxes without moving the label.
      const stretch = reducedMotion.matches ? 0 : Math.min(Math.abs(velocity) / 14000, .065);
      const drawnWidth = Math.min(width * (1 + stretch), bar.clientWidth - 12);
      const left = Math.max(6, Math.min(center - drawnWidth / 2, bar.clientWidth - drawnWidth - 6));
      glass.style.width = `${drawnWidth}px`;
      glass.style.transform = `translate3d(${left}px, 0, 0) scaleY(${1 - stretch * .65})`;
    };
    const animate = (time: number) => {
      const elapsed = lastTime ? Math.min((time - lastTime) / 1000, .032) : 1 / 60;
      lastTime = time;
      // Small integration steps keep the damped spring stable on slower screens.
      const steps = Math.ceil(elapsed / .008);
      const dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        velocity += ((targetCenter - center) * 420 - velocity * 32) * dt;
        widthVelocity += ((targetWidth - width) * 420 - widthVelocity * 32) * dt;
        center += velocity * dt;
        width += widthVelocity * dt;
      }
      const settled = Math.abs(targetCenter - center) < .05 && Math.abs(targetWidth - width) < .05 && Math.abs(velocity) < .5 && Math.abs(widthVelocity) < .5;
      if (settled) {
        center = targetCenter;
        width = targetWidth;
        velocity = widthVelocity = 0;
      }
      paint();
      frame = settled ? 0 : requestAnimationFrame(animate);
      if (settled) lastTime = 0;
    };
    const targetFor = (target: EventTarget | null) => {
      if (!(target instanceof Element) || !bar.contains(target)) return null;
      const link = target.closest("a");
      if (link?.parentElement === bar) return link;
      return target.closest(".resources-menu")?.querySelector<HTMLElement>("summary") ?? null;
    };
    const update = () => {
      if (!alive) return;
      if (!bar.offsetWidth) hovered = null;
      const focused = document.activeElement?.matches(":focus-visible") ? targetFor(document.activeElement) : null;
      const target = hovered ?? focused ?? bar.querySelector<HTMLElement>(".resources-menu[open] > summary");
      if (!target || !bar.offsetWidth) {
        glass.dataset.visible = "false";
        visible = false;
        stop();
        return;
      }
      const bounds = bar.getBoundingClientRect();
      const item = target.getBoundingClientRect();
      targetCenter = item.left - bounds.left - bar.clientLeft + item.width / 2;
      targetWidth = item.width + 20;
      if (!visible || reducedMotion.matches) {
        stop();
        center = targetCenter;
        width = targetWidth;
        velocity = widthVelocity = 0;
        paint();
      } else if (!frame) frame = requestAnimationFrame(animate);
      glass.dataset.visible = "true";
      visible = true;
    };
    const over = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = targetFor(event.target);
      // Keep the spring alive across the small gaps between links.
      if (!target) return;
      hovered = target;
      update();
    };
    const reflect = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reducedMotion.matches) return;
      const target = targetFor(event.target);
      if (!target || event.clientY > bar.getBoundingClientRect().bottom) return;
      const item = target.getBoundingClientRect();
      const light = Math.max(15, Math.min(85, (event.clientX - item.left) / item.width * 100));
      glass.style.setProperty("--bubble-light", `${light}%`);
    };
    const leave = () => { hovered = null; update(); };
    const blur = () => { queueMicrotask(update); };
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    bar.querySelectorAll(":scope > a, .resources-menu > summary").forEach(item => observer.observe(item));
    bar.addEventListener("pointerover", over);
    bar.addEventListener("pointermove", reflect);
    bar.addEventListener("pointerleave", leave);
    bar.addEventListener("focusin", update);
    bar.addEventListener("focusout", blur);
    bar.addEventListener("toggle", update, true);
    reducedMotion.addEventListener("change", update);
    void document.fonts.ready.then(update);
    return () => {
      alive = false;
      stop();
      observer.disconnect();
      bar.removeEventListener("pointerover", over);
      bar.removeEventListener("pointermove", reflect);
      bar.removeEventListener("pointerleave", leave);
      bar.removeEventListener("focusin", update);
      bar.removeEventListener("focusout", blur);
      bar.removeEventListener("toggle", update, true);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  return <div ref={nav} className="nav-links nav-glass">
    <NavigationGlass />
    <span ref={bubble} className="nav-hover-pill" aria-hidden="true" data-visible="false" />
    <a href="#solver">Solver</a>
    <a href="#learn">Learn</a>
    <a href="#question-bank">Question bank</a>
    <a href="#tutor">AI Tutor</a>
    <LandingResources />
  </div>;
}

export function LandingMobileMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && menu.current) menu.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  return <details ref={menu} className="mobile-menu" onToggle={(event) => setOpen(event.currentTarget.open)}
    onKeyDown={(event) => {
      if (event.key === "Escape" && menu.current?.open) {
        event.preventDefault();
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    }} onBlur={(event) => {
      // Touch browsers can blur the summary without focusing the tapped link.
      // Wait for its click rather than closing the menu before activation.
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget) && menu.current) menu.current.open = false;
    }}>
    <summary aria-label={open ? "Close menu" : "Open menu"} aria-controls="landing-mobile-links">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={open ? "M6 6l12 12M6 18 18 6" : "M4 7h16M4 12h16M4 17h16"} /></svg>
    </summary>
    <div className="mobile-menu-panel" id="landing-mobile-links" onClick={(event) => {
      if (event.target instanceof Element && event.target.closest("a") && menu.current) menu.current.open = false;
    }}>
      <div className="mobile-menu-group"><span>Explore SolvePlot</span><a href="#solver"><ScanLine aria-hidden="true" /><span>Solver</span></a><a href="#learn"><BookOpen aria-hidden="true" /><span>Learn</span></a><a href="#question-bank"><ListChecks aria-hidden="true" /><span>Question bank</span></a><a href="#tutor"><MessageCircle aria-hidden="true" /><span>AI Tutor</span></a></div>
      <div className="mobile-menu-group"><span>Resources</span><Link href="/guides" prefetch={false}><BookOpen aria-hidden="true" /><span>Guides</span></Link><a href="#faq"><CircleHelp aria-hidden="true" /><span>FAQ</span></a><Link href="/updates" prefetch={false}><Newspaper aria-hidden="true" /><span>Updates</span></Link><a href="#history"><History aria-hidden="true" /><span>History &amp; Saved tricks</span></a></div>
      <Link className="mobile-menu-login" href="/login" prefetch={false}><LogIn aria-hidden="true" /><span>Log in</span></Link>
    </div>
  </details>;
}

/** Native disclosure keeps ordinary links accessible by keyboard and touch. */
export function LandingResources() {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && menu.current && !menu.current.contains(event.target)) menu.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  return <details ref={menu} className="resources-menu" onKeyDown={event => {
    if (event.key === "Escape" && menu.current?.open) {
      event.preventDefault(); menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }} onBlur={event => {
    if (event.relatedTarget instanceof Node && menu.current && !event.currentTarget.contains(event.relatedTarget)) menu.current.open = false;
  }}>
    <summary>Resources <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></summary>
    <div className="resources-panel" onClick={event => {
      if (event.target instanceof Element && event.target.closest("a") && menu.current) menu.current.open = false;
    }}>
      <Link href="/guides" prefetch={false}><BookOpen aria-hidden="true" /><span>Guides<small>Worked SAT math examples</small></span></Link>
      <a href="#faq"><CircleHelp aria-hidden="true" /><span>FAQ<small>Answers about SolvePlot</small></span></a>
      <Link href="/updates" prefetch={false}><Newspaper aria-hidden="true" /><span>Updates<small>Recent product changes</small></span></Link>
      <a href="#history"><History aria-hidden="true" /><span>History &amp; Saved tricks<small>Revisit your solutions</small></span></a>
    </div>
  </details>;
}

type VideoKind = "solver" | "desmos" | "sat";
const recordings: Record<VideoKind, { desktop: string; phone: string; label: string }> = {
  solver: { desktop: "auto-solve-desktop", phone: "auto-solve-phone", label: "SolvePlot solving an SAT question, filling Desmos and explaining the solution" },
  desmos: { desktop: "learn-desmos-desktop", phone: "learn-desmos-phone", label: "The Desmos skills learning path in SolvePlot" },
  sat: { desktop: "learn-sat-desktop", phone: "learn-sat-phone", label: "The SAT math learning path in SolvePlot" },
};

/** Attach only the chosen recording near the viewport. A poster is enough until
 * then, and for reduced motion. No video source is included in server HTML. */
export function LandingVideo({ kind }: { kind: VideoKind }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const phone = matchMedia("(max-width: 600px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    const update = () => {
      const recording = recordings[kind][phone.matches ? "phone" : "desktop"];
      const source = `/landing/video/${recording}.webm`;

      if (!near || reduced.matches) {
        video.pause();
        if (reduced.matches && video.hasAttribute("src")) {
          video.removeAttribute("src");
          video.load();
        }
        return;
      }
      if (video.getAttribute("src") !== source) {
        video.src = source;
        video.load();
      }
      video.play().catch(() => { /* Browsers may decline autoplay; retain the poster. */ });
    };
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      update();
    }, { rootMargin: "250px 0px" });
    observer.observe(video);
    phone.addEventListener("change", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      phone.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
      video.pause();
    };
  }, [kind]);
  return <div className={`demo-media ${kind === "solver" ? "solver-demo" : "learn-demo"}`}>
    <picture>
      <source media="(max-width: 600px)" srcSet={`/landing/video/${recordings[kind].phone}-poster.webp`} />
      <img src={`/landing/video/${recordings[kind].desktop}-poster.webp`} width={kind === "solver" ? 3600 : 1120} height={kind === "solver" ? 2250 : 1216} alt="" loading="lazy" decoding="async" />
    </picture>
    <video ref={ref} className="demo-video"
    width={kind === "solver" ? 3600 : 1120} height={kind === "solver" ? 2250 : 1216}
    autoPlay muted loop playsInline preload="none" tabIndex={-1}
    onLoadedData={event => { event.currentTarget.dataset.ready = "true"; }}
    onEmptied={event => { delete event.currentTarget.dataset.ready; }}
    disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback"
    aria-label={recordings[kind].label} />
  </div>;
}

export function LandingMediaGuard({ children, className }: { children: ReactNode; className: string }) {
  const guard = (event: SyntheticEvent) => {
    if (event.target instanceof Element && event.target.closest(".shot-frame, .shot-card, .video-frame")) event.preventDefault();
  };
  return <div className={className} id="top" data-landing-mock onContextMenu={guard} onDragStart={guard} onDoubleClick={guard}>{children}</div>;
}

export function LearnPaths({ desmosTopics, satTopics, children }: { desmosTopics: ReactNode; satTopics: ReactNode; children: ReactNode }) {
  const [path, setPath] = useState<"desmos" | "sat">("desmos");
  const tabs = useRef<HTMLDivElement>(null);
  const chooseByKey = (event: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "desmos" : event.key === "End" ? "sat" : path === "desmos" ? "sat" : "desmos";
    setPath(next);
    tabs.current?.querySelector<HTMLButtonElement>(`#landing-tab-${next}`)?.focus();
  };
  return <>
    <div ref={tabs} className="tabs" role="tablist" aria-label="Learning path" onKeyDown={chooseByKey}>
      <button type="button" className={`tab ${path === "desmos" ? "on" : ""}`} id="landing-tab-desmos" role="tab" aria-selected={path === "desmos"} aria-controls="landing-panel-desmos" tabIndex={path === "desmos" ? 0 : -1} onClick={() => setPath("desmos")}><svg className="trace" viewBox="0 0 160 50" aria-hidden="true"><path pathLength="1" d="M-4 34 C 14 10, 34 10, 52 26 S 90 42, 108 26 S 146 10, 164 26" /></svg>Desmos skills</button>
      <button type="button" className={`tab ${path === "sat" ? "on" : ""}`} id="landing-tab-sat" role="tab" aria-selected={path === "sat"} aria-controls="landing-panel-sat" tabIndex={path === "sat" ? 0 : -1} onClick={() => setPath("sat")}><svg className="trace" viewBox="0 0 130 50" aria-hidden="true"><path pathLength="1" d="M14 -2 Q 65 84 116 -2" /></svg>SAT math</button>
    </div>
    <div className="learn-panel">
      <div id="landing-panel-desmos" role="tabpanel" aria-labelledby="landing-tab-desmos" hidden={path !== "desmos"} tabIndex={0}>{desmosTopics}</div>
      <div id="landing-panel-sat" role="tabpanel" aria-labelledby="landing-tab-sat" hidden={path !== "sat"} tabIndex={0}>{satTopics}</div>
      <div className="learn-preview"><div className="video-frame learn-video">
        <LandingVideo kind={path} />
      </div></div>
    </div>
    {children}
    <div className="center"><Link className="btn btn-green" href={path === "sat" ? "/learn?path=sat" : "/learn"} prefetch={false}>Start learning <span className="fly" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" /></svg></span></Link></div>
  </>;
}
