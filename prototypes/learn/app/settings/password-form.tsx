"use client";

import { useState, type FormEvent } from "react";
import { usePreviewReady } from "@learn/mock/use-preview-ready";
import styles from "./page.module.css";

export default function PasswordForm() {
  const ready = usePreviewReady();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("password") !== data.get("confirmation")) { setError("The passwords don’t match."); setMessage(""); return; }
    setError("");
    setMessage("Password form complete. This preview doesn’t change a real account.");
    event.currentTarget.reset();
  }
  return <form onSubmit={submit} className={styles.form}>
    <label>New password<input className="appField" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
    <label>Confirm password<input className="appField" name="confirmation" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {message && <p className={styles.success} role="status">{message}</p>}
    <button type="submit" className="primaryButton" disabled={!ready}>Update password</button>
  </form>;
}
