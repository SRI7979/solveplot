"use client";

import Link from "next/link";
import { History, Plus } from "lucide-react";
import PreviewShell from "@learn/components/preview-shell";
import { useMockWorkspace } from "@learn/mock/workspace-store";
import HistoryList from "./history-list";
import styles from "@learn/components/library-ui.module.css";

export default function HistoryPage() {
  const workspace = useMockWorkspace();
  const problems = workspace.problems.map(({ id, solution, created_at }) => ({ id, question: solution.question, answer: solution.answer, method: solution.method, status: solution.status, trick: solution.trick, created_at }));
  return <PreviewShell><div className={styles.page}>
    <header className={styles.heading}><div className={styles.title}><span className={styles.pageIcon}><History size={24} /></span><div><h1>History</h1><p>Reopen your questions and solutions.</p></div></div><Link href="/solve?new=1" className="primaryButton"><Plus size={17} />New problem</Link></header>
    {problems.length ? <HistoryList problems={problems} /> : <section className={styles.empty}><History size={28} /><h2>No saved problems yet</h2><p>Upload a question to save its explanation here.</p><Link href="/solve" className="secondaryButton">Open solver</Link></section>}
  </div></PreviewShell>;
}
