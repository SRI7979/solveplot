import type { CSSProperties } from "react";
import styles from "./question-bank-loading.module.css";

function Bone({ width = "100%", height = 14, className = "" }: { width?: CSSProperties["width"]; height?: number; className?: string }) {
  return <span className={`${styles.bone} ${className}`} style={{ width, height }} />;
}

/** The practice content is preloaded; only its UI bundle needs a fallback. */
export function BankPracticeSkeleton() {
  return <div className={styles.practiceContent} aria-hidden="true">
    <div className={styles.questionHeading}><Bone width={42} height={42} /><Bone width={150} height={16} /><Bone width={70} height={12} /></div>
    <div className={styles.prompt}><Bone height={19} /><Bone width="91%" height={19} /><Bone width="62%" height={19} /></div>
    <div className={styles.answers}>{[0, 1, 2, 3].map(item => <div key={item}><Bone width={30} height={30} className={styles.circle} /><Bone width={`${28 + item % 2 * 12}%`} height={17} /></div>)}</div>
  </div>;
}

export function BankPracticeToolbarSkeleton() {
  return <div className={styles.practiceTools} aria-hidden="true"><Bone width={90} height={26} /><div><Bone width={100} height={40} /><Bone width={100} height={40} /><Bone width={100} height={40} /></div></div>;
}

export function BankPracticeFooterSkeleton() {
  return <div className={styles.practiceFooter} aria-hidden="true"><Bone width="20%" height={42} /><Bone width="32%" height={42} /><Bone width="12%" height={42} /></div>;
}
