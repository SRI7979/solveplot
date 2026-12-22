"use client";

import type { ReactNode } from "react";
import { Sky } from "./Sky";
import "./cloud.css";
import styles from "./workspace-banner.module.css";

export default function WorkspaceBanner({
  tone,
  title,
  description,
  illustration,
  backdrop,
  children,
}: {
  tone: "azure" | "violet" | "mint" | "gold" | "rose" | "iris" | "coral" | "lagoon";
  title: string;
  description: string;
  illustration: ReactNode;
  backdrop?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`cloud-page ${styles.banner}`} data-tone={tone}>
      {backdrop ? <div className={styles.scenery} aria-hidden>{backdrop}</div> : <Sky compact />}
      <div className={styles.intro}>
        <div className={styles.copy}>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className={styles.actions}>{children}</div>
        </div>
        <div className={styles.art} aria-hidden="true">{illustration}</div>
      </div>
    </div>
  );
}
