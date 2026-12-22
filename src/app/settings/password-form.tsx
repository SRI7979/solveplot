"use client";

import { useActionState, useRef, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { updatePassword, type PasswordState } from "./actions";
import styles from "./page.module.css";

export default function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const submitting = useRef(false);
  const [state, action, pending] = useActionState<PasswordState, FormData>(
    async (previous, form) => {
      try {
        const result = await updatePassword(previous, form);
        if (result.message) { setPassword(""); setConfirmation(""); }
        return result;
      } catch (error) {
        unstable_rethrow(error);
        return { error: "Your password could not be updated. Check your connection and try again." };
      } finally { submitting.current = false; }
    },
    {},
  );
  return (
    <form action={action} className={styles.form} onSubmit={event => {
      if (submitting.current) event.preventDefault();
      else submitting.current = true;
    }}>
      <label>
        New password
        <input
          className="appField"
          name="password"
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          disabled={pending}
        />
      </label>
      <label>
        Confirm password
        <input
          className="appField"
          name="confirmation"
          type="password"
          value={confirmation}
          onChange={event => setConfirmation(event.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          disabled={pending}
        />
      </label>
      {state.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className={styles.success} role="status">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        className="primaryButton"
        data-primary
        disabled={pending}
      >
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
