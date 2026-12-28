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

import { Horizon } from "./Plots.jsx";
import { Gear } from "@phosphor-icons/react/dist/csr/Gear";
import { Exam } from "@phosphor-icons/react/dist/csr/Exam";
import { BookOpen } from "@phosphor-icons/react/dist/csr/BookOpen";
import { Question } from "@phosphor-icons/react/dist/csr/Question";
import { Newspaper } from "@phosphor-icons/react/dist/csr/Newspaper";
import { ClockCounterClockwise } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";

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
    <a href={to} className={className}>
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

function Links({ items }) {
  return items.map(([label, path, Icon]) => (
    <a key={label} href={path}>
      {Icon && <Icon aria-hidden />}
      {label}
    </a>
  ));
}

export function Header() {
  const menu = [...resources, ["Settings", "/settings", Gear]];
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
      className={scrolled ? "scrolled" : ""}
      onClick={(event) => {
        if (event.target.closest("a")) setOpen(null);
      }}
    >
      <div className="bar">
        <Brand />
        <nav aria-label="Main navigation" className="main-nav">
          <Links items={sections} />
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
              <Links items={menu} />
            </div>
          </div>
        </nav>
        <div className="access">
          <a className="login" href="/login">Sign in</a>
          <a className="signup" href="/tutor">Open app</a>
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
          <Links items={sections} />
          <hr />
          <Links items={menu} />
          <a href="/login" className="tiny-login">Sign in</a>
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
      ["English lessons", "/learn?path=english"],
      ["SAT Math lessons", "/learn?path=sat"],
      ["Desmos lessons", "/learn"],
      ["AI Tutor", "/tutor"],
      ["Vocabulary", "/vocab"],
    ],
  ],
  [
    "Practice",
    [
      ["Question bank", "/question-bank"],
      ["Practice tests", "/practice-tests"],
      ["Question Rush", "/study/rush"],
      ["Challenge Bank", "/study/challenge"],
      ["History", "/history"],
      ["Saved tricks", "/tricks"],
    ],
  ],
  [
    "Resources",
    [
      ["Study planner", "/study-planner"],
      ["Cheat sheets", "/study/sheets"],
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
      ["Plans", "/plans"],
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
          <h2>Ready to start your SAT prep?</h2>
          <div className="actions">
            <Action to="/tutor" className="start">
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
