import SolvePlotLogo from "@/components/solveplot-logo";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { AuthForm } from "../../login/auth-form";
import styles from "../../login/page.module.css";

export const metadata = { title: "Reset password · SolvePlot preview" };
export default function ResetPasswordPage() {
  return <WorkspaceAppearance className={styles.entry}><main className={styles.page}><SolvePlotLogo centered variant="workspace" /><section className={`${styles.card} appPageEnter`}><AuthForm mode="reset" next="/solve" /></section></main></WorkspaceAppearance>;
}
