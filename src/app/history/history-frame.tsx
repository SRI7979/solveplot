"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, CircleCheck, History, Plus } from "lucide-react";
import { GuestAuthScope, GuestSignInButton } from "@/components/guest-auth-provider";
import { Header } from "@/components/cloud/Navigation";
import { Sky } from "@/components/cloud/Sky";
import { PlaybackButton } from "@/components/cloud/PlaybackButton";
import "@/components/cloud/cloud.css";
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
  const [paused, setPaused] = useState(false);
  return (
    <GuestAuthScope authenticated={authenticated}>
      <div className={`cloud-page ${styles.page}`}>
        <Header history authenticated={authenticated} />
        <main>
          <div className={styles.banner} data-paused={paused}>
            <Sky compact paused={paused} />
            <div className={styles.intro}>
              <div className={styles.copy}>
                <h1>History</h1>
                <p>
                  {authenticated
                    ? "Reopen a question to review your solution and graph"
                    : "Sign in to save your questions, graphs and solutions"}
                </p>
                <div className={styles.actions}>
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
                    {authenticated ? (
                      "Saved tricks"
                    ) : (
                      <>
                        <Plus size={16} /> New problem
                      </>
                    )}
                  </Link>
                </div>
              </div>
              <GraphStack />
            </div>
            <PlaybackButton paused={paused} label="History animation" toggle={() => setPaused(!paused)} />
          </div>
          <section className={styles.content} aria-label="Question history">
            {children}
          </section>
        </main>
      </div>
    </GuestAuthScope>
  );
}
