import type { ReactNode } from "react";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import PreviewNav from "./preview-nav";
import styles from "./preview-shell.module.css";

export default function PreviewShell({ children, layout = "page" }: { children: ReactNode; layout?: "page" | "workspace" }) {
  return <WorkspaceAppearance className={styles.shell}>
    <header className={styles.header}><PreviewNav /></header>
    <main className={`${styles.main} ${layout === "page" ? styles.historyMain : ""}`}>{children}</main>
  </WorkspaceAppearance>;
}
