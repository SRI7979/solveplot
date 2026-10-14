import { AppearanceStudio, AppearanceThemeToggle } from "@/components/appearance-studio";
import PasswordForm from "./password-form";
import styles from "./page.module.css";

export default function SettingsContent({ email, name }: { email?: string; name?: string }) {
  return (
    <div className={styles.page}>
      <header className={styles.heading}><h1>Settings</h1><p>Manage your account and workspace preferences</p></header>
      <section className={styles.section} aria-labelledby="appearance-heading">
        <div className={styles.sectionHeading}><h2 id="appearance-heading">Appearance</h2><p>Customize your workspace</p></div>
        <div className={styles.sectionBody}>
          <div className={styles.preferenceRow}>
            <div><h3>Color mode</h3><p>Use a light, dark, or system appearance</p></div>
            <AppearanceThemeToggle labels />
          </div>
          <AppearanceStudio settings />
        </div>
      </section>
      <section className={styles.section} aria-labelledby="account-heading">
        <div className={styles.sectionHeading}><h2 id="account-heading">Account</h2><p>Your sign-in details</p></div>
        <dl className={styles.accountDetails}>
          {name && <div><dt>Name</dt><dd>{name}</dd></div>}
          <div><dt>Email</dt><dd>{email || "No email available"}</dd></div>
        </dl>
      </section>
      <section className={styles.section} aria-labelledby="password-heading">
        <div className={styles.sectionHeading}><h2 id="password-heading">Password</h2><p>Choose a new password for your account</p></div>
        <div className={styles.sectionBody}><PasswordForm /></div>
      </section>
    </div>
  );
}
