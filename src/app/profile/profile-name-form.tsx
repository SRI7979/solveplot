"use client";
import { useActionState, useRef, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { updateProfileName } from "./actions";
import styles from "@/app/settings/page.module.css";
export default function ProfileNameForm({ name }: { name: string }) {
  const [draftName, setDraftName] = useState(name);
  const submitting = useRef(false);
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof updateProfileName>>, form: FormData) => {
    try { return await updateProfileName(previous, form); }
    catch (error) {
      unstable_rethrow(error);
      return { error: "Your profile could not be updated. Check your connection and try again." };
    }
    finally { submitting.current = false; }
  }, {});
  return (
    <form action={action} className={styles.form} style={{ marginTop: 24 }} onSubmit={event => {
      if (submitting.current) event.preventDefault();
      else submitting.current = true;
    }}>
      <label htmlFor="profile-name">
        Display name
        <input
          className="appField"
          id="profile-name"
          name="name"
          value={draftName}
          onChange={event => setDraftName(event.target.value)}
          disabled={pending}
          required
          maxLength={80}
          autoComplete="name"
        />
      </label>
      <button type="submit" className="secondaryButton" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </button>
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
    </form>
  );
}
