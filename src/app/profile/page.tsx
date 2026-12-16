import Link from "next/link";
import { Settings } from "lucide-react";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import StudyIllustration from "@/components/cloud/StudyIllustration";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/auth/actions";
import HistoryShell from "@/app/history/history-shell";
import PasswordForm from "@/app/settings/password-form";
import ProfileNameForm from "./profile-name-form";
import styles from "@/app/settings/page.module.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your profile | SolvePlot",
  robots: { index: false, follow: false },
};
export default async function ProfilePage() {
  const user = await requireUser("/profile");
  return (
    <HistoryShell fullWidth {...user} active="profile">
      <div>
        <WorkspaceBanner tone="iris" title="Your profile" description="Manage your account details and password" illustration={<StudyIllustration subject="profile" />}>
          <Link href="/settings"><Settings size={16} /> Settings</Link>
        </WorkspaceBanner>
        <div className={styles.page}>
          <section className={styles.card}>
            <h2>Account</h2>
            <div className={styles.accountRow}>
              <span>Email</span>
              <strong>{user.email || "No email available"}</strong>
            </div>
            <ProfileNameForm name={user.name ?? ""} />
          </section>
          <section className={styles.card}>
            <h2>Password</h2>
            <p>Change your password</p>
            <PasswordForm />
          </section>
          <form action={signOut}>
            <button type="submit" className="secondaryButton">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </HistoryShell>
  );
}
