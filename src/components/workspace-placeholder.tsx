import type { CSSProperties } from "react";
import styles from "./workspace-loading.module.css";

export type WorkspaceLoadingView = "rush" | "challenge" | "analysis" | "mistakes" | "sheets" | "vocab" | "study-planner" | "tutor" | "practice-tests" | "question-bank" | "question-bank-analytics" | "solve" | "learn" | "history" | "tricks" | "settings" | "profile" | "history-detail";

function Bone({ width = "100%", height = 13, className = "" }: { width?: CSSProperties["width"]; height?: number; className?: string }) {
  return <span className={`${styles.bone} ${className}`} style={{ width, height }} />;
}

function Copy({ short = false }: { short?: boolean }) {
  return <div className={styles.copy}><Bone /><Bone width={short ? "54%" : "86%"} /></div>;
}

function Graph({ compact = false }: { compact?: boolean }) {
  return <div className={`${styles.graph} ${compact ? styles.compactGraph : ""}`}><div className={styles.graphRows}>{[0, 1, 2].map((row) => <div key={row}><Bone width="66%" /><Bone width="35%" /></div>)}</div><div className={styles.grid}><span /><i /></div></div>;
}

function PreviewGrid({ columns, art = 128 }: { columns: number; art?: number }) {
  return <div className={styles.tiles} data-columns={columns}>
    {Array.from({ length: columns }, (_, i) =>
      <div key={i} className={styles.tile}>
        <Bone height={art} />
        <div className={styles.details}>
          <Bone width="36%" height={10} />
          <Bone width="72%" height={19} />
          <Copy short />
          <Bone width="44%" height={14} />
        </div>
      </div>
    )}
  </div>;
}

function Toolbar({ filters = false }: { filters?: boolean }) {
  return <div className={styles.toolbar}>
    <Bone width="24%" height={27} />
    <Bone width="min(260px, 40%)" height={42} className={styles.pill} />
    {filters && <Bone width="14%" height={42} className={styles.pill} />}
  </div>;
}

function Rows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) =>
    <div className={styles.row} key={index}>
      <Bone width={40} height={40} className={styles.icon} />
      <div><Bone width={index % 2 ? "59%" : "70%"} height={16} /><Bone width="36%" height={11} /></div>
      <Bone width="16%" height={28} className={styles.pill} />
    </div>
  );
}

function StudyCards({count=2}:{count?:number}) {
  return <div className={styles.studyCards} data-count={count}>
    {Array.from({length:count},(_,i) => <div key={i} className={styles.featured}>
      <div className={styles.copy}>
        <Bone width="59%" height={27} /><Bone width="78%" /><Bone width="58%" height={6} />
        <Bone width="48%" height={15} />
      </div>
      <Bone width="38%" height={123} className={styles.icon} />
    </div>)}
  </div>;
}

function Body({ view }: { view: WorkspaceLoadingView }) {
  switch (view) {
    case "rush": case "challenge":
      return <><Bone height={97} className={styles.icon}/><StudyCards/><Bone height={202} className={styles.icon}/></>;
    case "mistakes":
      return <><Toolbar/><Bone height={110} className={styles.icon}/><Rows count={3}/></>;
    case "sheets":
      return <><Toolbar/><StudyCards/><StudyCards/></>;
    case "question-bank":
      return <><StudyCards /><Bone width={260} height={30} /><Bone height={120} className={styles.icon}/><Bone height={290} className={styles.icon}/></>;
    case "tutor":
      return <div className={styles.chatLoading}>
        <div className={styles.chatHistory}><Bone height={38} className={styles.icon}/><Bone width={120}/></div>
        <div className={styles.tutor}>
          <Bone width={76} height={76} className={styles.icon}/><Bone width="60%" height={29}/>
          {[0,1,2,3,4].map(n => <Bone key={n} width="54%" height={16}/>)}
          <Bone height={120} className={styles.icon}/>
        </div>
      </div>;
    case "vocab":
      return <><Toolbar/><StudyCards count={3}/><Bone height={93} className={styles.icon}/></>;
    case "study-planner":
      return <><Toolbar/>
        <div className={styles.planLoading}>
          <div className={styles.details}><Rows count={6}/></div>
          <div className={styles.details}><Bone width={175} height={22}/><Bone height={310} className={styles.icon}/></div>
        </div></>;
    case "analysis":
    case "question-bank-analytics":
      return <><PreviewGrid columns={4} art={6} /><Bone height={215} className={styles.icon} /><Rows count={3} /></>;
    case "practice-tests":
      return <><PreviewGrid columns={2} art={168} /><Rows count={2} /></>;
    case "learn":
      return <>
        <Toolbar />
        <Bone height={22} width="35%" />
        <div className={styles.featured}><Bone width="19%" height={88} className={styles.icon} /><Copy short /><Bone width="16%" height={40} className={styles.pill} /></div>
        <Bone height={6} /><PreviewGrid columns={3} />
      </>;
    case "history":
      return <><Toolbar filters /><Rows count={6} /></>;
    case "tricks":
      return <><Toolbar /><PreviewGrid columns={3} art={106} /></>;
    case "settings":
      return <><Bone width={142} height={23} /><Rows count={1} /><div className={styles.swatches}>
        {Array.from({ length: 6 }, (_, i) => <Bone key={i} height={78} className={styles.icon} />)}
      </div><Rows count={3} /></>;
    case "profile":
      return <>{[1,2].map(i => <div key={i} className={styles.tile}>
        <div className={styles.details}>
          <Bone width="25%" height={20} /><Bone width="40%" /><Bone height={44} className={styles.field} />
          <Bone width={124} height={38} className={styles.pill} />
        </div>
      </div>)}</>;
    case "solve":
      return <>
        <div className={styles.uploadTitle}>
          <div className={styles.copy}><Bone width="65%" height={36} /><Bone /></div>
          <Bone width={296} height={46} className={styles.field} />
        </div>
        <div className={styles.upload}>
          <Bone width={126} height={82} className={styles.icon} /><Bone width="40%" height={22} />
          <Bone width="30%" /><Bone width={132} height={42} className={styles.pill} />
        </div>
        <Rows count={1} />
      </>;
    case "history-detail":
      return <SavedProblemSkeleton />;
  }
}

function SavedProblemSkeleton() {
  return <div className={styles.savedProblem}><div className={styles.savedSolution}><div className={styles.sectionHeading}><Bone width={96} height={13} /><Bone width={90} height={35} className={styles.pill} /></div><div className={styles.questionCopy}><Copy /><Bone width="68%" /></div><div className={styles.solutionDivider} /><Bone width={170} height={22} /><Bone height={62} className={styles.icon} /><Bone width={130} height={11} /><Bone width="80%" height={24} /><Copy /><div className={styles.solutionStep}><Bone width={26} height={26} className={styles.icon} /><Copy /></div><div className={styles.solutionStep}><Bone width={26} height={26} className={styles.icon} /><Copy /></div></div><div className={styles.savedCalculator}><div className={styles.calculatorToolbar}><Bone width={90} height={17} /><Bone width={122} height={33} className={styles.pill} /></div><Graph /><div className={styles.calculatorFooter}><Bone width={90} height={10} /><Bone width={130} height={31} className={styles.pill} /></div></div></div>;
}

const titleViews: Record<string, WorkspaceLoadingView> = { "SolvePlot Tutor": "tutor", Vocab: "vocab", "Study planner": "study-planner", "Practice tests": "practice-tests", "Question bank": "question-bank", Solver: "solve", Learn: "learn", History: "history", "Saved tricks": "tricks", Settings: "settings", "Your profile": "profile", "Saved problem": "history-detail" };

/** Route-specific visual hierarchy, shared by route fallbacks and navigation overlays. */
export default function WorkspacePlaceholder({ title, variant = titleViews[title] ?? "history" }: { title: string; variant?: WorkspaceLoadingView }) {
  const studyTool = ["rush", "challenge", "sheets", "analysis", "mistakes"].includes(variant);
  return <div className={styles.page} data-loading-view={variant} data-study-tool={studyTool || undefined} aria-busy="true">
    <span role="status" className={styles.srOnly}>Loading {title}</span>
    <div aria-hidden="true" className={styles.frame}>
      {studyTool ? <div className={styles.studyHeading}><Bone width="38%" height={32}/><Bone width="31%" height={32} className={styles.icon}/></div> : !["history-detail", "solve", "tutor", "question-bank-analytics"].includes(variant) && <div className={styles.banner}>
        <Bone width="38%" height={35} />
        <Bone width="50%" height={14} />
        <Bone width={128} height={40} className={styles.pill} />
      </div>}
      <div className={styles.body}><Body view={variant} /></div>
    </div>
  </div>;
}

/** Full-screen exercise loading has no workspace sidebar, matching the player. */
export function ExercisePlaceholder({ checkpoint = false }: { checkpoint?: boolean }) {
  return <div className={styles.exerciseLoading} data-loading-view={checkpoint ? "checkpoint" : "lesson"} aria-busy="true"><span role="status" className={styles.srOnly}>Opening {checkpoint ? "checkpoint" : "lesson"}…</span><div aria-hidden="true"><div className={styles.exerciseHeader}><Bone width="min(48%, 600px)" height={10} className={styles.pill} /><Bone width={38} height={12} /></div><div className={styles.exerciseFrame}><div className={styles.exerciseEyebrow}><Bone width={checkpoint ? 150 : 200} height={11} /></div><div className={styles.exerciseContent}><Bone width={checkpoint ? "82%" : "67%"} height={28} /><Copy />{checkpoint ? <><div className={styles.exerciseCalculator}><div className={styles.calculatorToolbar}><Bone width={85} height={14} /><Bone width={110} height={31} className={styles.pill} /></div><Graph compact /></div><div className={styles.answerChoices}>{[0, 1, 2].map((item) => <Bone key={item} height={62} className={styles.field} />)}</div></> : <><div className={styles.teachingVisual}>{[0, 1, 2].map((item) => <div key={item}><Bone width="55%" height={11} /><Bone width="75%" height={26} /><Bone width="92%" height={11} /></div>)}</div><div className={styles.entryPreview}><Bone width={75} height={11} /><Bone width="45%" height={22} /></div></>}</div><div className={styles.exerciseActions}><Bone width={checkpoint ? 275 : 250} height={56} className={styles.pill} /></div></div></div></div>;
}
