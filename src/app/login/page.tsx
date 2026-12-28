import { PRIVATE_ROBOTS } from "@/lib/site-metadata";
import Link from "next/link";
import { redirect } from "next/navigation";
import SolvePlotLogo from "@/components/solveplot-logo";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { getCurrentUser } from "@/lib/auth";
import { safeAuthRedirect } from "@/lib/auth-redirect";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { AuthForm } from "./auth-form";
import styles from "./page.module.css";

export const metadata = { robots: PRIVATE_ROBOTS, title: "Sign in · SolvePlot" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeAuthRedirect(params.next);
  const mode =
    params.mode === "signup" || params.mode === "forgot" || params.mode === "resend"
      ? params.mode
      : "signin";
  const user = await getCurrentUser();
  if (
    user &&
    params.notice !== "signout-error" &&
    params.notice !== "google-cancelled" &&
    params.notice !== "google-error"
  )
    redirect(next);
  const configured = Boolean(getSupabaseConfig());
  const notice =
    params.notice === "link-expired"
      ? "This link has expired, was already used, or was opened in a different browser. Sign in, request a verification email, or reset your password."
      : params.notice === "signout-error"
        ? "Sign-out could not be completed. Please try again."
        : params.notice === "google-cancelled"
          ? "Google sign-in was cancelled. You can try again."
          : params.notice === "google-error"
            ? "Google sign-in could not finish. Please try again."
            : undefined;

  return (
    <WorkspaceAppearance className={styles.entry}>
      <main className={styles.page}>
        <SolvePlotLogo centered variant="workspace" />
        <section className={`${styles.card} appPageEnter`}>
          {configured ? (
            <AuthForm mode={mode} next={next} notice={notice} key={mode}
              description={(next.startsWith("/practice-tests") || next.startsWith("/predictions")) ? "Sign in to take SAT Math practice tests and review your results." : undefined} />
          ) : (
            <>
              <h1>Accounts are almost ready</h1>
              <p className={styles.subtitle}>
                Connect Supabase to enable sign-in and save your problems.
              </p>
              <p className={styles.setup}>
                Add the Supabase URL and publishable key to{" "}
                <code>.env.local</code>, then restart the app. The project
                README has the setup steps.
              </p>
              <Link prefetch={false} href="/" className={`${styles.button} secondaryButton`}>
                Back to SolvePlot
              </Link>
            </>
          )}
        </section>
      </main>
    </WorkspaceAppearance>
  );
}
