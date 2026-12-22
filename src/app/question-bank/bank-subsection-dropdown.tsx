"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import type { BankDomain, BankQuestionSummary, BankSkill } from "@/lib/question-bank-types";
import type { QuestionBankProgress } from "@/lib/question-bank-progress";
import { bankAnsweredCount, toggleBankSkills } from "@/lib/question-bank-filters";
import BankDiagram from "./bank-diagram";
import { domainDetails } from "./bank-catalog-content";
import styles from "./bank-catalog.module.css";

export default function BankSubsectionDropdown({ domain, skills, catalog, progress, selected, onChange }: {
  domain: BankDomain; skills: BankSkill[]; catalog: BankQuestionSummary[]; progress: QuestionBankProgress;
  selected: string[]; onChange: (value: string[]) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const lastFirst = useRef(false);
  const [open, setOpen] = useState(false);
  const position = useCallback((dismissOffscreen = false) => {
    const rect = trigger.current?.getBoundingClientRect();
    const menu = panel.current;
    if (!rect || !menu) return;
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? window.innerWidth;
    const height = viewport?.height ?? window.innerHeight;
    // Filtering can move the trigger below the viewport. Keep the open picker
    // anchored while selecting; dismiss only when the user scrolls it away.
    if (rect.bottom < top || rect.top > top + height) {
      if (dismissOffscreen) menu.hidePopover();
      return;
    }
    const below = top + height - rect.bottom - 20;
    const above = rect.top - top - 20;
    const upward = below < Math.min(240, skills.length * 72 + 100) && above > below;
    const menuWidth = Math.min(380, width - 24);
    Object.assign(menu.style, {
      width: `${menuWidth}px`,
      left: `${Math.max(left + 12, Math.min(rect.left, left + width - menuWidth - 12))}px`,
      top: upward ? "auto" : `${rect.bottom + 8}px`,
      bottom: upward ? `${window.innerHeight - rect.top + 8}px` : "auto",
      maxHeight: `${Math.max(100, Math.min(520, upward ? above : below))}px`,
    });
  }, [skills.length]);

  // A partial-selection label can change the card height on narrow screens.
  useLayoutEffect(() => { if (open) position(); }, [open, selected, position]);

  function close(restoreFocus = false) {
    panel.current?.hidePopover();
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  function focusChoice() {
    const choices = panel.current?.querySelectorAll<HTMLInputElement>("input");
    choices?.[lastFirst.current ? choices.length - 1 : 0]?.focus({ preventScroll: true });
  }

  useEffect(() => {
    function dismiss(event: Event) {
      if (!panel.current?.matches(":popover-open")) return;
      if (event.target instanceof Node && (panel.current?.contains(event.target) || trigger.current?.contains(event.target))) return;
      panel.current?.hidePopover();
    }
    function followScroll(event: Event) {
      if (!panel.current?.matches(":popover-open")) return;
      if (event.target instanceof Node && panel.current?.contains(event.target)) return;
      position(true);
    }
    const resize = () => panel.current?.hidePopover();
    document.addEventListener("focusin", dismiss);
    document.addEventListener("scroll", followScroll, true);
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("scroll", followScroll, true);
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
    };
  }, [position]);

  return <>
    <button ref={trigger} id={`${id}-trigger`} type="button" className={styles.subsectionsTrigger}
      popoverTarget={id} aria-label={`${domain} subsections`} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      onClick={event => {
        event.preventDefault();
        if (panel.current?.matches(":popover-open")) close();
        else { lastFirst.current = false; position(); panel.current?.showPopover(); focusChoice(); }
      }}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          lastFirst.current = event.key === "ArrowUp";
          position(); panel.current?.showPopover(); focusChoice();
        }
      }}>
      Subsections<span>{skills.filter(skill => selected.includes(skill.id)).length}/{skills.length}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    <div ref={panel} id={id} data-flyout="subjects" popover="auto" role="dialog" aria-labelledby={`${id}-heading`} className={styles.subsectionPanel}
      onToggle={event => {
        const visible = (event.nativeEvent as ToggleEvent).newState === "open";
        setOpen(visible);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
        else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) && event.target instanceof HTMLInputElement) {
          const choices = Array.from(panel.current?.querySelectorAll<HTMLInputElement>("input") ?? []);
          const index = choices.indexOf(event.target);
          const next = event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length;
          event.preventDefault(); choices[next]?.focus();
        }
      }}>
      <div className={styles.subsectionHeader}><div><h3 id={`${id}-heading`}>{domainDetails[domain].title} subsections</h3><p>Choose any combination</p></div>
        <button type="button" className={styles.closePanel} onClick={() => close(true)} aria-label="Close subsections"><X size={18} /></button>
      </div>
      <div className={styles.subsectionList}>{skills.map(skill => {
        const rows = catalog.filter(q => q.skillId === skill.id);
        return <label key={skill.id} data-menu-row className={styles.subsectionOption} data-selected={selected.includes(skill.id)}>
          <input type="checkbox" checked={selected.includes(skill.id)} onChange={() => onChange(toggleBankSkills(selected, [skill.id]))} />
          <span className={styles.subsectionArt}><BankDiagram domain={skill.domain} skill={skill.id} /></span>
          <span><strong>{skill.title}</strong><small>{bankAnsweredCount(rows, progress)} of {rows.length} answered</small></span>
        </label>;
      })}</div>
    </div>
  </>;
}
