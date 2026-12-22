"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import styles from "./guides.module.css";

/** A Desmos entry or two, ready to paste into a row. */
export function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  async function copy() {
    if (timer.current) clearTimeout(timer.current);
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }
  return <div className={styles.code}>
    <div className={styles.codeBar}><span>{label ?? "Desmos"}</span><button type="button" onClick={() => void copy()} aria-label={copied ? "Copied" : "Copy entry"}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? "Copied" : "Copy"}</button></div>
    <pre><code>{code}</code></pre>
    {copyError && <p className={styles.copyFeedback} role="status">Clipboard access is unavailable. Select the entry to copy it.</p>}
  </div>;
}
