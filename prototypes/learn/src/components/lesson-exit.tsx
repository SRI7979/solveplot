"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import styles from "./lesson-exit.module.css";

export default function LessonExit({ href, className, complete = false, checkpoint = false, children }: {
  href: string; className?: string; complete?: boolean; checkpoint?: boolean; children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const previousOverflow = useRef("");
  const open = useRef(false);
  const title = useId();
  const description = useId();
  const router = useRouter();
  useEffect(() => () => { if (open.current) document.body.style.overflow = previousOverflow.current; }, []);
  function close() {
    open.current = false;
    dialog.current?.close();
    document.body.style.overflow = previousOverflow.current;
    trigger.current?.focus();
  }
  return <>
    <Link ref={trigger} href={href} className={className} aria-label="Back to lessons" onNavigate={(event) => {
      if (complete) return;
      event.preventDefault();
      previousOverflow.current = document.body.style.overflow;
      open.current = true;
      document.body.style.overflow = "hidden";
      dialog.current?.showModal();
    }}>{children ?? <X size={23} />}</Link>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={title} aria-describedby={description}
      onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.content}>
        <h2 id={title}>Are you sure?</h2>
        <p id={description}>If you quit, your answers in this {checkpoint ? "checkpoint" : "lesson"} will reset.</p>
        <button type="button" className={styles.keep} autoFocus onClick={close}><span>Keep learning</span></button>
        <button type="button" className={styles.quit} onClick={() => { close(); router.push(href); }}>Quit</button>
      </div>
    </dialog>
  </>;
}
