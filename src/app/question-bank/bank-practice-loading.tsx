"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { BankPracticeFooterSkeleton, BankPracticeSkeleton, BankPracticeToolbarSkeleton } from "@/components/question-bank-loading";
import styles from "./bank-exercise.module.css";
import loading from "./bank-practice-loading.module.css";

export default function BankPracticeLoading({ onExit }: { onExit: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const { overflow } = document.documentElement.style;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, []);
  return <dialog ref={ref} className={styles.practice} aria-label="Opening practice question" onCancel={event => { event.preventDefault(); onExit(); }} data-loading-view="question-bank-practice">
    <div className={styles.practiceMain}>
    <header className={loading.toolbar}>
      <button className={styles.exitButton} onClick={onExit} aria-label="Back to question bank"><ArrowLeft size={21} /></button>
      <BankPracticeToolbarSkeleton />
    </header>
    <div className={loading.body} aria-busy="true"><span role="status" className={loading.srOnly}>Opening practice question</span><BankPracticeSkeleton /></div>
    <footer className={loading.footer}><BankPracticeFooterSkeleton /></footer>
    </div>
  </dialog>;
}
