"use client";

import Link from "next/link";
import { trickPracticeHref } from "@/lib/trick-practice";
import { ArrowRight, Bookmark, Repeat2 } from "lucide-react";
import { LearnIcon } from "@/components/product-icons";
import { useGuestAuth } from "./guest-auth-provider";
import type { Tutor } from "./tutor-panel";
import explanation from "./solution-explanation.module.css";
import practice from "./practice-workspace.module.css";

/** A public example has no owned solve ID. Its account actions ask for sign-in. */
export function useGuestSampleTutor(): Tutor {
  const { requestSignIn } = useGuestAuth();
  const ask = () => requestSignIn("tutor", "/solve");
  return {
    enabled: true,
    view: { status: "idle" },
    openAt: null,
    open: ask,
    submit: ask,
    retry: ask,
    edit: ask,
    requestPractice: () => requestSignIn("practice", "/solve"),
    stop: () => {},
    close: () => {},
  };
}

export function GuestSampleSaveButton() {
  const { requestSignIn } = useGuestAuth();
  return <button type="button" className={`${explanation.copyButton} secondaryButton`} onClick={() => requestSignIn("save", "/solve")}>
    <Bookmark size={15} /> Save this trick
  </button>;
}

export function GuestSamplePracticeActions() {
  return <div className={practice.actions} data-tutor-ignore>
    <Link prefetch={false} href={trickPracticeHref("bracket-regression")} className="secondaryButton">
      <Repeat2 size={17} /> Practice this trick <ArrowRight size={16} />
    </Link>
    <Link prefetch={false} href="/learn/bracket-regression" className={practice.lessonLink}>
      <LearnIcon size={16} /><span>Learn Bracket regression<small>Example and interactive lesson</small></span>
    </Link>
  </div>;
}
