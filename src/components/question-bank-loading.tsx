import type { CSSProperties } from "react";
import styles from "./question-bank-loading.module.css";

function Bone({ width = "100%", height = 14, className = "" }: { width?: CSSProperties["width"]; height?: number; className?: string }) {
  return <span className={`${styles.bone} ${className}`} style={{ width, height }} />;
}

/** Match the illustrated domains and question library while data loads. */
export function BankCatalogSkeleton({ predictions = false }: { predictions?: boolean } = {}) {
  return <div className={styles.page} data-loading-view={predictions ? "predictions" : "question-bank"} aria-busy="true">
    <span className={styles.srOnly} role="status">{predictions ? "Loading predictions" : "Loading question bank"}</span>
    <div className={`${styles.catalog} ${styles.catalogPreview}`} aria-hidden="true">
      <div className={styles.heading}><Bone width={120} height={14} /><Bone width="min(310px, 90%)" height={38} /><Bone width="min(470px, 100%)" height={15} /></div>
      <div className={styles.heading}><Bone width={180} height={28} /></div>
      <div className={styles.catalogFilters}><Bone height={46} className={styles.pill} /><Bone height={60} />{[0, 1].map(filter => <Bone key={filter} height={44} className={styles.pill} />)}</div>
      <div className={styles.domainCards}>{[0, 1, 2, 3].map(domain => <div key={domain} className={styles.domainCard}>
        <Bone height={110} /><Bone width="75%" height={22} /><Bone height={13} /><Bone width="85%" height={13} /><Bone height={5} /><Bone height={44} className={styles.pill} />
      </div>)}</div>
      <div className={styles.questionCards}>{[0, 1, 2, 3].map(question => <div key={question} className={styles.questionCard}>
        <Bone height={76} className={styles.questionArt} /><div className={styles.questionCopy}><Bone width="45%" height={12} /><Bone width="80%" height={21} /><Bone width="95%" height={13} /><Bone width={80} height={22} /></div><Bone width={110} height={42} className={styles.pill} />
      </div>)}</div>
    </div>
  </div>;
}

export function BankAnalyticsSkeleton() {
  return <div className={`${styles.page} ${styles.analyticsPage}`} data-loading-view="question-bank-analytics" aria-busy="true">
    <span className={styles.srOnly} role="status">Loading question analytics</span>
    <div aria-hidden="true">
      <Bone width={180} />
      <div className={styles.analyticsHeading}><Bone width={30} height={30} /><Bone width="min(290px, 75%)" height={32} /></div>
      <div className={styles.stats}>{[0, 1, 2, 3].map(item => <div key={item}><Bone width="80%" /><Bone width={62} height={38} /><Bone width="68%" height={11} /></div>)}</div>
      <div className={styles.chart}><Bone width={160} height={23} /><Bone width="70%" /><div className={styles.chartGrid} /><div className={styles.chartLabels}>{[0, 1, 2, 3, 4, 5, 6].map(day => <Bone key={day} width={30} height={10} />)}</div></div>
      <div className={styles.recent}><Bone width={165} height={22} />{[0, 1, 2].map(item => <div key={item}><Bone width="54%" height={16} /><Bone width={80} height={13} /></div>)}</div>
    </div>
  </div>;
}

/** The practice content is preloaded; only its UI bundle needs a fallback. */
export function BankPracticeSkeleton() {
  return <div className={styles.practiceContent} aria-hidden="true">
    <div className={styles.questionHeading}><Bone width={42} height={42} /><Bone width={150} height={16} /><Bone width={70} height={12} /></div>
    <div className={styles.prompt}><Bone height={19} /><Bone width="91%" height={19} /><Bone width="62%" height={19} /></div>
    <div className={styles.answers}>{[0, 1, 2, 3].map(item => <div key={item}><Bone width={30} height={30} className={styles.circle} /><Bone width={`${28 + item % 2 * 12}%`} height={17} /></div>)}</div>
    <div className={styles.check}><Bone width={145} height={46} /></div>
  </div>;
}

export function BankPracticeToolbarSkeleton() {
  return <div className={styles.practiceTools} aria-hidden="true"><Bone width={90} height={26} /><div><Bone width={100} height={40} /><Bone width={100} height={40} /><Bone width={100} height={40} /></div></div>;
}

export function BankPracticeFooterSkeleton() {
  return <div className={styles.practiceFooter} aria-hidden="true"><Bone width={142} height={44} /><Bone width={120} height={44} /></div>;
}
