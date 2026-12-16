"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CircleCheck, History, Plus } from "lucide-react";
import { GuestSignInButton } from "@/components/guest-auth-provider";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import styles from "./history.module.css";

function GraphStack() {
  return (
    <div className={styles.stack} aria-hidden="true">
      <Image src="/images/cloud/systems-worked.webp" alt="" width={1120} height={720} unoptimized />
      <Image src="/images/cloud/quadratic-intersections.webp" alt="" width={1120} height={720} unoptimized />
      <span className={styles.clock}>
        <History strokeWidth={2.3} />
      </span>
      <span className={styles.result}>
        <CircleCheck fill="#1cba73" color="white" /> Answer <b>7</b>
      </span>
    </div>
  );
}

export default function HistoryFrame({
  authenticated,
  children,
}: {
  authenticated: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`cloud-page ${styles.page}`}>
      <WorkspaceBanner tone="violet"
        title="History"
        description={authenticated
          ? "Reopen a question to review your solution and graph"
          : "Sign in to save your questions, graphs and solutions"}
        illustration={<GraphStack />}
      >
        {authenticated ? (
          <Link href="/solve?new=1">
            <Plus size={17} /> New problem
          </Link>
        ) : (
          <GuestSignInButton next="/history" className={styles.signIn}>
            Sign in <ArrowRight size={16} />
          </GuestSignInButton>
        )}
        <Link href={authenticated ? "/tricks" : "/solve?new=1"}>
          {authenticated ? "Saved tricks" : <><Plus size={16} /> New problem</>}
        </Link>
      </WorkspaceBanner>
      <section className={styles.content} aria-label="Question history">
        {children}
      </section>
    </div>
  );
}
