"use client";
import {blockUsage} from "@/components/preview-actions";
import { countSample } from "@/components/plan-simulation";
import { useGuestAuth } from "@/components/guest-auth-provider";
import { useEffect, useRef, useState } from "react";
import { SolvePlotTutorIcon } from "@/components/product-icons";
import MathText from "@/components/math-text";
import { ResponseActions } from "@/components/tutor-conversation";
import chat from "@/components/tutor-conversation.module.css";
import s from "./study.module.css";
import styles from "./review-tools.module.css";
import Link from "next/link";

// Uses the existing authenticated, metered study endpoint. Student text stays out of links.
export default function AskCoach({
  question,
  label,
  disabled = false,
}: {
  question: string;
  label: string;
  disabled?: boolean;
}) {
  const { isGuest, requestSignIn } = useGuestAuth();
  const [reply, setReply] = useState<{ title: string; meaning: string; whyHere: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function submit() {
    if (busy || disabled) return;
    if (blockUsage("replies")) return;
    if (isGuest) {
      requestSignIn("tutor", location.pathname + location.search);
      return;
    }
    setBusy(true);
    setError("");
    const abort = new AbortController();
    controller.current = abort;
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "study",
          question: question.length > 2000 ? question.split("\n")[0].slice(0, 2000) : question,
          previous: question.length > 2000 ? question.slice(question.indexOf("\n") + 1).slice(-4000) : "",
        }),
        signal: abort.signal,
      });
      if (response.status === 401) {
        requestSignIn("tutor", location.pathname + location.search);
        return;
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Please try again.");
        return;
      }
      if (process.env.NODE_ENV === "development" && !abort.signal.aborted) countSample("replies");
      setReply(data);
    } catch {
      if (!abort.signal.aborted) setError("The Tutor could not connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.ask}>
      {!reply && (
        <button type="button" className={s.button} disabled={busy || disabled} onClick={submit}>
          <SolvePlotTutorIcon size={18} />
          {busy ? "Thinking…" : label}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {reply && (
        <article className={chat.conversation} aria-live="polite">
          <div className={chat.author}>
            <SolvePlotTutorIcon /> SolvePlot
          </div>
          <div className={chat.response}>
            <h3>{reply.title}</h3>
            <p>
              <MathText>{reply.meaning}</MathText>
            </p>
            <p>
              <MathText>{reply.whyHere}</MathText>
            </p>
          </div>
          <ResponseActions
            text={[reply.title, reply.meaning, reply.whyHere].join("\n\n")}
            onRetry={busy ? undefined : submit}
          />
          {busy && <p role="status">Thinking…</p>}
          <Link href="/tutor" className={s.mutedLink}>
            Open Tutor →
          </Link>
        </article>
      )}
    </div>
  );
}
