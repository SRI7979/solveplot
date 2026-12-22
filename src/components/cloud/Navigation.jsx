"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { ArrowUp } from "@phosphor-icons/react/dist/csr/ArrowUp";
import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { List } from "@phosphor-icons/react/dist/csr/List";
import { X } from "@phosphor-icons/react/dist/csr/X";
import { InstagramLogo } from "@phosphor-icons/react/dist/csr/InstagramLogo";
import { YoutubeLogo } from "@phosphor-icons/react/dist/csr/YoutubeLogo";
import { TiktokLogo } from "@phosphor-icons/react/dist/csr/TiktokLogo";

import { Horizon } from "./Plots.jsx";
import { Gear } from "@phosphor-icons/react/dist/csr/Gear";
import { Exam } from "@phosphor-icons/react/dist/csr/Exam";
import { BookOpen } from "@phosphor-icons/react/dist/csr/BookOpen";
import { Question } from "@phosphor-icons/react/dist/csr/Question";
import { Newspaper } from "@phosphor-icons/react/dist/csr/Newspaper";
import { ClockCounterClockwise } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";

// Practice tests still live on the public site.
export const destination = (path) =>
  /^\/(practice-tests)(\?|$)/.test(path) ? new URL(path, "https://solveplot.com").href : path;
const sections = [
  ["Solver", "#solver"],
  ["Learn", "#learn"],
  ["Question bank", "#question-bank"],
  ["AI Tutor", "#tutor"],
];
const resources = [
  ["Practice tests", "#tests", Exam],
  ["Guides", "/guides", BookOpen],
  ["History", "/history", ClockCounterClockwise],
  ["Saved tricks", "/tricks", BookmarkSimple],
  ["FAQ", "#faq", Question],
  ["Updates", "/updates", Newspaper],
];
const support = "mailto:solveplotsupport@gmail.com";

export function Action({ to, children, className = "text-link", arrow = true }) {
  return (
    <a href={destination(to)} className={className}>
      {children}
      {arrow && <ArrowRight aria-hidden weight="bold" />}
    </a>
  );
}

function Brand({ home = "#top" }) {
  return (
    <a href={home} aria-label="SolvePlot home" className="brand">
      <Image unoptimized loading="eager" src="/images/cloud/logo.svg" alt="" width={32} height={32} />
      SolvePlot
    </a>
  );
}

function Links({ items, current }) {
  return items.map(([label, path, Icon]) => (
    <a key={label} aria-current={current === path ? "page" : undefined} href={destination(path)}>
      {Icon && <Icon aria-hidden />}
      {label}
    </a>
  ));
}

const libraryLinks = [
  ["Solver", "/solve"],
  ["Learn", "/learn"],
  ["Question bank", "/question-bank"],
  ["History", "/history"],
];
const libraryResources = [
  ["Practice tests", "/practice-tests", Exam],
  ["Saved tricks", "/tricks", BookmarkSimple],
  ["Guides", "/guides", BookOpen],
  ["FAQ", "/faq", Question],
  ["Updates", "/updates", Newspaper],
];

export function Header({ history = false, authenticated = false, current = "", compact = false }) {
  const active = history ? "/history" : current;
  const links = active ? libraryLinks : sections;
  const menu = [...(active ? libraryResources : resources)];
  if (!authenticated) menu.push(["Settings", "/settings", Gear]);
  const login = active ? "/login?next=" + active : "/login";
  const signup = active ? "/login?mode=signup&next=" + active : "/login?mode=signup";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(null);
  const header = useRef(null);
  const toggle = useRef(null);
  const mobile = useRef(null);

  useEffect(() => {
    const position = () => setScrolled(window.scrollY > 15);
    const breakpoint = matchMedia("(max-width:820px)");
    const close = () => setOpen(null);
    position();
    window.addEventListener("scroll", position, { passive: true });
    breakpoint.addEventListener("change", close);
    return () => {
      window.removeEventListener("scroll", position);
      breakpoint.removeEventListener("change", close);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!header.current.contains(event.target)) setOpen(null);
    }
    function escape(event) {
      if (event.key !== "Escape") return;
      (open === "mobile" ? mobile : toggle).current.focus();
      setOpen(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const changeMenu = (name) => setOpen((current) => (current === name ? null : name));
  return (
    <header
      ref={header}
      className={scrolled || compact ? "scrolled" : ""}
      onClick={(event) => {
        if (event.target.closest("a")) setOpen(null);
      }}
    >
      <div className="bar">
        <Brand home={active ? "/" : "#top"} />
        <nav aria-label="Main navigation" className="main-nav">
          <Links items={links} current={active || "/"} />
          <div
            className="resources"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
            }}
          >
            <button
              ref={toggle}
              aria-expanded={open === "resources"}
              aria-controls="resource-menu"
              onClick={() => changeMenu("resources")}
            >
              Resources <CaretDown weight="bold" aria-hidden />
            </button>
            <div data-flyout="navigation" className="menu-sheet" hidden={open !== "resources"} id="resource-menu">
              <Links items={menu} current={active} />
            </div>
          </div>
        </nav>
        <div className="access">
          {authenticated ? (
            <>
              <a className="login" href="/settings" aria-current={active === "/settings" ? "page" : undefined}>
                Settings
              </a>
              <a className="signup" href="/profile">
                Profile
              </a>
            </>
          ) : (
            <>
              <a className="login" href={login}>
                Log in
              </a>
              <a className="signup" href={signup}>
                Sign up
              </a>
            </>
          )}
          <button
            aria-label={open === "mobile" ? "Close menu" : "Open menu"}
            ref={mobile}
            className="menu"
            onClick={() => changeMenu("mobile")}
            aria-expanded={open === "mobile"}
            aria-controls="mobile-nav"
          >
            {open === "mobile" ? <X size={24} /> : <List size={25} />}
          </button>
        </div>
        <nav
          aria-label="Mobile navigation"
          data-flyout="navigation" className="menu-sheet mobile-nav"
          id="mobile-nav"
          hidden={open !== "mobile"}
        >
          <Links items={links} current={active || "/"} />
          <hr />
          <Links items={menu} current={active} />
          <a href={authenticated ? "/settings" : login} className="tiny-login">
            {authenticated ? "Settings" : "Log in"}
          </a>
        </nav>
      </div>
    </header>
  );
}

const footerLinks = [
  [
    "Study",
    [
      ["Solver", "/solve"],
      ["SAT Math lessons", "/learn?path=sat"],
      ["Desmos lessons", "/learn"],
      ["AI Tutor", "#tutor"],
    ],
  ],
  [
    "Practice",
    [
      ["Question bank", "/question-bank"],
      ["Practice tests", "/practice-tests"],
      ["History", "/history"],
      ["Saved tricks", "/tricks"],
    ],
  ],
  [
    "Resources",
    [
      ["Guides", "/guides"],
      ["FAQ", "/faq"],
      ["Updates", "/updates"],
      ["Contact support", support],
    ],
  ],
  [
    "SolvePlot",
    [
      ["Log in", "/login"],
      ["Create account", "/login?mode=signup"],
      ["Privacy policy", "/privacy"],
      ["Terms of use", "/terms"],
    ],
  ],
];

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="closing">
          <h2>Solve an SAT Math question</h2>
          <div className="actions">
            <Action to="/solve" className="start">
              Try SolvePlot free
            </Action>
          </div>
        </div>
        <div className="directory">
          <div className="signature">
            <Brand />
            <p>SolvePlot is an independent study tool. It isn’t affiliated with College Board or Desmos.</p>
            <div className="socials">
              <a aria-label="Instagram" href="https://www.instagram.com/solveplot/">
                <InstagramLogo />
              </a>
              <a aria-label="YouTube" href="https://www.youtube.com/channel/UCoKUGCYBftdoaTkxzgyPK_Q">
                <YoutubeLogo />
              </a>
              <a aria-label="TikTok" href="https://www.tiktok.com/@solveplot">
                <TiktokLogo />
              </a>
            </div>
          </div>
          {footerLinks.map(([title, items]) => (
            <div key={title} className="directory-col">
              <h3>{title}</h3>
              <Links items={items} />
            </div>
          ))}
        </div>
        <div className="endline">
          <span>© {new Date().getFullYear()} SolvePlot</span>
          <a href="#top">
            Back to top <ArrowUp aria-hidden />
          </a>
        </div>
      </div>
      <div className="valley" aria-hidden="true">
        <Horizon />
      </div>
    </footer>
  );
}
