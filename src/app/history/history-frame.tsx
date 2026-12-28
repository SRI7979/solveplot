"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { GuestSignInButton } from "@/components/guest-auth-provider";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import styles from "./history.module.css";

export default function HistoryFrame({
  authenticated,
  children,
}: {
  authenticated: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`cloud-page ${styles.page}`}>
      <WorkspaceBanner scene="history"
        title="History"
        description={authenticated
          ? "Reopen a question to review your solution and graph"
          : "Sign in to save your questions, graphs and solutions"}
      >
        {authenticated ? (
          <Link prefetch={false} href="/solve?new=1">
            <Plus size={17} /> New problem
          </Link>
        ) : (
          <GuestSignInButton next="/history" className={styles.signIn}>
            Sign in <ArrowRight size={16} />
          </GuestSignInButton>
        )}
        <Link prefetch={false} href={authenticated ? "/tricks" : "/solve?new=1"}>
          {authenticated ? "Saved tricks" : <><Plus size={16} /> New problem</>}
        </Link>
      </WorkspaceBanner>
      <section className={styles.content} aria-label="Question history">
        {children}
      </section>
    </div>
  );
}
