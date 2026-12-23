import { DEFAULT_AUTH_DESTINATION } from "@/lib/auth-redirect";
import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import SolvePlotLogo from "@/components/solveplot-logo";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/app/login/auth-form";
import styles from "@/app/login/page.module.css";

export const metadata = { robots: PRIVATE_ROBOTS, title: "Reset password · SolvePlot" };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  if (!(await getCurrentUser()))
    redirect("/login?mode=forgot&notice=link-expired");
  return (
    <WorkspaceAppearance className={styles.entry}>
      <main className={styles.page}>
        <SolvePlotLogo centered variant="workspace" />
        <section className={`${styles.card} appPageEnter`}>
          <AuthForm mode="reset" next={DEFAULT_AUTH_DESTINATION} />
        </section>
      </main>
    </WorkspaceAppearance>
  );
}
