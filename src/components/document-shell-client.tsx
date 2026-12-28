"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import styles from "./document-shell.module.css";

export type DocumentPage = { href: string; title: string; kind: "Guide" | "Update"; keywords: string };
/** Chrome for the public reading pages: a slim top bar, search and reading progress. */
export default function DocumentShellClient({ children, section, pages }: { children: ReactNode; section: "guides" | "updates"; pages: readonly DocumentPage[] }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const needle = query.trim().toLowerCase();
  const results = pages.filter(page => `${page.title} ${page.kind} ${page.keywords}`.toLowerCase().includes(needle));

  function openSearch() { setQuery(""); setActive(0); dialog.current?.showModal(); requestAnimationFrame(() => input.current?.focus()); }
  function closeSearch() { dialog.current?.close(); }

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else { setQuery(""); setActive(0); dialog.current?.showModal(); requestAnimationFrame(() => input.current?.focus()); }
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, []);

  // Reading progress drives a hairline under the bar through one custom property.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.current?.style.setProperty("--progress", max > 0 ? String(Math.min(1, Math.max(0, window.scrollY / max))) : "0");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); if (frame) cancelAnimationFrame(frame); };
  }, [pathname]);

  function searchKey(event: ReactKeyboardEvent) {
    if (event.key === "Escape") { event.preventDefault(); closeSearch(); }
    else if (event.key === "ArrowDown") { event.preventDefault(); setActive(value => Math.min(results.length - 1, value + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive(value => Math.max(0, value - 1)); }
    else if (event.key === "Enter" && results[active]) { event.preventDefault(); closeSearch(); window.location.assign(results[active].href); }
  }

  return <div className={styles.shell} data-section={section}>
    <a href="#document-content" className={styles.skip}>Skip to content</a>
    <div ref={bar} className={styles.bar}>
      <div className={styles.barInner}>
        <Link prefetch={false} href="/?landing=1" className={styles.brand} aria-label="SolvePlot home"><Image src="/landing/logo.svg" alt="" width={26} height={26} /><span>SolvePlot</span></Link>
        <div className={styles.actions}>
          <button type="button" className={styles.search} onClick={openSearch} aria-label="Search guides and updates"><Search size={15} /><span>Search</span><kbd>/</kbd></button>
          <Link prefetch={false} href="/solve" className={styles.solver}>Open solver <ArrowUpRight size={14} /></Link>
        </div>
      </div>
      <i className={styles.progress} aria-hidden="true" />
    </div>
    <div className={styles.content} id="document-content" tabIndex={-1}>{children}</div>
    <dialog ref={dialog} className={styles.dialog} aria-label="Search guides and updates" onClick={event => { if (event.target === event.currentTarget) closeSearch(); }} onKeyDown={searchKey}>
      <div className={styles.field} data-textbox><Search size={18} /><input ref={input} type="search" value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} placeholder="Search guides and updates" aria-label="Search guides and updates" /><button type="button" className={styles.icon} onClick={closeSearch} aria-label="Close search"><X size={16} /></button></div>
      <div className={styles.results} role="listbox" aria-label="Results">
        {results.length ? results.map((page, index) => <Link prefetch={false} key={page.href} href={page.href} role="option" aria-selected={index === active} data-active={index === active} onMouseEnter={() => setActive(index)} onClick={closeSearch}><span>{page.title}</span><small>{page.kind}</small>{index === active && <CornerDownLeft size={13} />}</Link>) : <p>No pages match that.</p>}
      </div>
    </dialog>
  </div>;
}
