"use client";

import { useEffect, useState } from "react";
import styles from "./guides.module.css";

/** "On this page" list that follows the section being read. */
export function GuideToc({ items }: { items: readonly { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0]?.id);
  useEffect(() => {
    const targets = items.map(item => document.getElementById(item.id)).filter((node): node is HTMLElement => Boolean(node));
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting ? entry.boundingClientRect.top : Infinity);
      const visible = [...seen].filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1])[0];
      if (visible) setCurrent(visible[0]);
    }, { rootMargin: "-80px 0px -60% 0px" });
    targets.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [items]);
  return <nav className={styles.toc} aria-label="On this page"><span>On this page</span><ol>{items.map(item => <li key={item.id}><a href={`#${item.id}`} aria-current={current === item.id ? "location" : undefined}>{item.label}</a></li>)}</ol></nav>;
}
