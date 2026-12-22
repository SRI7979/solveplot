import type { ReactNode } from "react";
import styles from "./workspace-section.module.css";
import SolvePlotLogo from "@/components/solveplot-logo";
import AccountNav from "@/components/account-nav";
import workspace from "@/app/solve/page.module.css";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { GuestAuthScope } from "@/components/guest-auth-provider";

export default function HistoryShell({
  email,
  avatarUrl,
  name,
  active = "history",
  fullWidth = false,
  authenticated = true,
  children,
}: {
  email?: string;
  avatarUrl?: string;
  name?: string;
  active?: "vocab" | "study-planner" | "tutor" | "practice-tests" | "question-bank" | "learn" | "history" | "tricks" | "settings" | "profile";
  authenticated?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}) {
  const study = fullWidth && ["question-bank","study-planner","vocab","tutor"].includes(active);
  const content = fullWidth
    ? styles.section
    : active === "question-bank" || active === "practice-tests"
      ? `${workspace.historyMain} ${workspace.bankMain}`
      : workspace.historyMain;
  return (
    <GuestAuthScope authenticated={authenticated}>
      <WorkspaceAppearance className={study ? workspace.shell + " " + styles.study : workspace.shell}>
        <header className={workspace.header}>
          <AccountNav email={email} avatarUrl={avatarUrl} name={name} active={active} />
          {fullWidth && (
            <div className={styles.mobileBrand}>
              <SolvePlotLogo variant="workspace" />
            </div>
          )}
        </header>
        <main className={`${workspace.main} ${content}`}>{children}</main>
      </WorkspaceAppearance>
    </GuestAuthScope>
  );
}
