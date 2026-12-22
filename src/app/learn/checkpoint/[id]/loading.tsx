import Link from "next/link";
import { X } from "lucide-react";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import styles from "../../lesson-reader.module.css";

export default function LoadingCheckpoint() {
  return <WorkspaceAppearance className={styles.shell}>
    <header className={styles.topbar}><Link href="/learn" className={styles.exit} aria-label="Back to learning path"><X size={21} /></Link><span role="status" className={styles.loadingLabel}>Opening checkpoint…</span></header>
    <div className={styles.progressRow}><div className={styles.progress} /></div>
    <div className={styles.layout} aria-hidden="true"><div className={styles.loadingLesson}><div /><div /><div /></div><div className={styles.loadingCalculator} /></div>
  </WorkspaceAppearance>;
}
