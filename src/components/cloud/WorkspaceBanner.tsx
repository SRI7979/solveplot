"use client";

import type { ReactNode } from "react";
import { StudyBuddy } from "../study/study-buddy";
import StudySky from "./study-sky";
import { skies, type Scene } from "./section-skies";
import "./cloud.css";
import styles from "./workspace-banner.module.css";

export default function WorkspaceBanner({
  scene,
  backdrop,
  title,
  description,
  children,
}: {
  scene: Scene;
  backdrop?: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className={"cloud-page " + styles.banner} style={skies[scene]}>
      <div className={styles.scenery} aria-hidden>
        {backdrop ?? <StudySky scene={scene} />}
      </div>
      <div className={styles.intro}>
        <div className={styles.copy}>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className={styles.actions}>{children}</div>
        </div>
        <div className={styles.art} aria-hidden="true">
          <StudyBuddy pose={scene} />
        </div>
      </div>
    </div>
  );
}
