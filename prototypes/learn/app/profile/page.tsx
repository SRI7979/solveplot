"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import PreviewShell from "@learn/components/preview-shell";
import { updateMockAccount, useMockAccount } from "@learn/mock/account-store";
import { usePreviewReady } from "@learn/mock/use-preview-ready";
import PasswordForm from "../settings/password-form";
import styles from "../settings/page.module.css";

export default function ProfilePage() {
  const account = useMockAccount();
  const router = useRouter();
  const ready = usePreviewReady();
  const [message, setMessage] = useState("");
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) return;
    updateMockAccount({ ...account, name });
    setMessage("Display name saved.");
  }
  return <PreviewShell><div className={`${styles.page} appPageEnter`}>
    <header className="wsPageHeading"><h1>Your profile</h1><p>Manage your account.</p></header>
    <section className={styles.card}>
      <h2>Account</h2>
      <div className={styles.accountRow}><span>Email</span><strong>{account.email}</strong></div>
      <form onSubmit={save} className={styles.form} style={{ marginTop: 24 }}>
        <label htmlFor="profile-name">Display name<input key={account.name} className="appField" id="profile-name" name="name" defaultValue={account.name} required maxLength={80} autoComplete="name" onChange={() => setMessage("")} /></label>
        <button type="submit" className="secondaryButton" disabled={!ready}>Save changes</button>
        {message && <p className={styles.success} role="status">{message}</p>}
      </form>
    </section>
    <section className={styles.card}><h2>Password</h2><p>Choose a new password for your account.</p><PasswordForm /></section>
    <button type="button" className="secondaryButton" disabled={!ready} onClick={() => { updateMockAccount({ ...account, signedIn: false }); router.push("/login"); }}>Sign out</button>
  </div></PreviewShell>;
}
