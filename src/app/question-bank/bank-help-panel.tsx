"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { X } from "lucide-react";
import { SolutionIcon } from "./bank-icons";
import { TutorIcon, type Tutor } from "@/components/tutor-panel";
import TutorConversation from "@/components/tutor-conversation";
import styles from "./bank-help-panel.module.css";

export type BankHelpTab = "tutor" | "solution";

const mobileHelpQuery = "(max-width: 900px)";
function subscribeMobileHelp(callback: () => void) {
  const media = window.matchMedia(mobileHelpQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
const getMobileHelp = () => window.matchMedia(mobileHelpQuery).matches;
const getServerMobileHelp = () => false;

export function useMobileHelp() {
  return useSyncExternalStore(subscribeMobileHelp, getMobileHelp, getServerMobileHelp);
}

/** Both help views share a dock; switching tabs preserves the current question. */
export default function BankHelpPanel({ tab, tutor, mobile, onWidthChange, onTabChange, onClose, children }: {
  tab: BankHelpTab; tutor: Tutor; mobile: boolean;
  onWidthChange: (width: number | null) => void;
  onTabChange: (tab: BankHelpTab) => void; onClose: () => void; children: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; width: number } | null>(null);
  const [resizing, setResizing] = useState(false);
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(() => typeof window === "undefined" ? 1440 : window.innerWidth);
  const minimumWidth = 320;
  const maximumWidth = Math.max(minimumWidth, Math.min(900, viewportWidth - 420));
  const resize = (width: number) => onWidthChange(Math.round(Math.max(minimumWidth, Math.min(maximumWidth, width))));
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setMeasuredWidth(Math.round(element.getBoundingClientRect().width)));
    observer.observe(element);
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => { observer.disconnect(); window.removeEventListener("resize", onResize); };
  }, []);
  useEffect(() => {
    tabs.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);
  // Also move focus when a contextual Ask AI button changes the active tab.
  useEffect(() => {
    if (panel.current?.querySelector('[hidden]')?.contains(document.activeElement)) {
      tabs.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }, [tab]);
  const selection = tutor.view.status === "idle" ? null : tutor.view.ask.selection;
  const selectionKey = selection?.kind === "row" ? `row:${selection.row}` : `text:${selection?.text ?? ""}`;
  return <aside ref={panel} id={`${id}-help`} className={styles.panel} role={mobile ? "dialog" : "complementary"}
    aria-modal={mobile || undefined} aria-label="Question help" data-bank-help-panel data-resizing={resizing}
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      if (event.key !== "Tab" || !mobile) return;
      const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, a[href], [tabindex="0"]') ?? [])
        .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
    {!mobile && <div className={styles.resizeHandle} role="separator" tabIndex={0}
      aria-label="Resize question help" aria-orientation="vertical" aria-controls={`${id}-help`}
      aria-valuemin={minimumWidth} aria-valuemax={maximumWidth} aria-valuenow={measuredWidth || undefined}
      aria-valuetext={`${measuredWidth} pixels wide`} aria-describedby={`${id}-resize-hint`}
      title="Drag to resize. Double-click to reset."
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointerId: event.pointerId, startX: event.clientX, width: panel.current?.getBoundingClientRect().width ?? measuredWidth };
        setResizing(true);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (current?.pointerId === event.pointerId) resize(current.width + current.startX - event.clientX);
      }}
      onPointerUp={event => {
        if (drag.current?.pointerId !== event.pointerId) return;
        drag.current = null; setResizing(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onLostPointerCapture={() => { drag.current = null; setResizing(false); }}
      onDoubleClick={() => onWidthChange(null)}
      onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const step = event.shiftKey ? 64 : 24;
        const width = panel.current?.getBoundingClientRect().width ?? measuredWidth;
        resize(event.key === "Home" ? minimumWidth : event.key === "End" ? maximumWidth : width + (event.key === "ArrowLeft" ? step : -step));
      }} />}
    <span id={`${id}-resize-hint`} className={styles.srOnly}>Drag the border or use Left and Right arrow keys to resize. Home sets the narrowest width; End sets the widest.</span>
    <header className={styles.header}>
      <span className={styles.brand}>Question help</span>
      <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close question help"><X size={19} /></button>
    </header>
    <div ref={tabs} className={styles.tabs} role="tablist" aria-label="Question help views" onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? "tutor" : event.key === "End" ? "solution" : tab === "tutor" ? "solution" : "tutor";
      onTabChange(next);
      tabs.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
    }}>
      {(["tutor", "solution"] as const).map(value => <button key={value} type="button" role="tab" data-tab={value}
        id={`${id}-${value}-tab`} aria-controls={`${id}-${value}`} aria-selected={tab === value} tabIndex={tab === value ? 0 : -1}
        onClick={() => onTabChange(value)}>{value === "tutor" ? <TutorIcon /> : <SolutionIcon size={17} />}{value === "tutor" ? "Ask AI" : "Solution"}</button>)}
    </div>
    <div id={`${id}-tutor`} role="tabpanel" aria-labelledby={`${id}-tutor-tab`} hidden={tab !== "tutor"} className={styles.tutorTab}>
      <TutorConversation key={`${JSON.stringify(tutor.source)}:${selectionKey}`} tutor={tutor} />
    </div>
    <div id={`${id}-solution`} role="tabpanel" aria-labelledby={`${id}-solution-tab`} tabIndex={0} hidden={tab !== "solution"} className={styles.solutionTab}>
      {children}
    </div>
  </aside>;
}
