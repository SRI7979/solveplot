"use client";

import { useState, type ReactNode, type MouseEvent } from "react";
import Image from "next/image";
import { Bookmark, Check, CheckCircle2, GraduationCap, Palette, ScanLine } from "lucide-react";
import { useAppearance, WorkspaceAppearance } from "@/components/appearance-provider";
import { GuestAuthScope } from "@/components/guest-auth-provider";
import { getPalette } from "@/lib/workspace-palettes";
import { Header } from "./Navigation";
import { PlaybackButton } from "./PlaybackButton";
import { Sky } from "./Sky";
import "./cloud.css";
import styles from "./study.module.css";

type Page = "learn" | "question-bank" | "settings" | "solve";

export function StudyNav({
  page,
  authenticated,
  compact = false,
  saveDraft,
  onDraftError,
}: {
  page: Page;
  authenticated: boolean;
  compact?: boolean;
  saveDraft?: () => Promise<void>;
  onDraftError?: () => void;
}) {
  async function preserveDraft(event: MouseEvent<HTMLDivElement>) {
    if (
      !saveDraft ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event.target instanceof Element ? event.target.closest("a") : null;
    if (!anchor || anchor.pathname !== "/login") return;
    event.preventDefault();
    try {
      await saveDraft();
      window.location.assign(anchor.href);
    } catch {
      onDraftError?.();
    }
  }
  return (
    <div className={`cloud-page ${styles.nav}`} data-compact={compact} onClick={preserveDraft}>
      <Header current={`/${page}`} authenticated={authenticated} compact={compact} />
    </div>
  );
}

export function StudyFrame({
  page,
  authenticated,
  children,
}: {
  page: Page;
  authenticated: boolean;
  children: ReactNode;
}) {
  return (
    <GuestAuthScope authenticated={authenticated}>
      <StudyNav page={page} authenticated={authenticated} />
      <WorkspaceAppearance className={styles.page}>
        <main>{children}</main>
      </WorkspaceAppearance>
    </GuestAuthScope>
  );
}

function Illustration({ page }: { page: Page }) {
  const { preferences } = useAppearance();
  const palette = getPalette(preferences.palette);
  const colors = palette.swatches ?? [palette.accent, palette.secondary, palette.tertiary, palette.canvas];
  const Icon = { solve: ScanLine, learn: GraduationCap, settings: Palette, "question-bank": Bookmark }[page];
  return (
    <div className={styles.art} data-page={page} aria-hidden="true">
      {page === "settings" ? (
        <>
          <div className={styles.swatches}>
            {colors.slice(0, 4).map((color, i) => (
              <i key={i} style={{ background: color }} />
            ))}
          </div>
          <div className={styles.type}>Aa</div>
          <span className={styles.note}>
            <CheckCircle2 /> {palette.name}
          </span>
        </>
      ) : page === "question-bank" ? (
        <>
          <div className={styles.problem}>
            <strong>
              5<i>x</i> + 8 = 43
            </strong>
            <span>
              <b>A</b> 5
            </span>
            <span>
              <b>B</b> 7 <Check />
            </span>
            <span>
              <b>C</b> 8
            </span>
          </div>
          <span className={styles.note}>
            <CheckCircle2 /> Correct
          </span>
        </>
      ) : (
        <>
          <Image
            className={styles.plot}
            src={
              page === "solve"
                ? "/images/cloud/quadratic-intersections.webp"
                : "/images/cloud/systems-worked.webp"
            }
            width={1120}
            height={720}
            unoptimized
            alt=""
          />
          <span className={styles.note}>
            {page === "learn" ? (
              <>
                <CheckCircle2 /> Intersections
              </>
            ) : (
              <>
                <CheckCircle2 /> <i>x</i> = 7
              </>
            )}
          </span>
        </>
      )}
      <span className={styles.badge}>
        <Icon strokeWidth={2} />
      </span>
    </div>
  );
}

export function StudyBanner({
  page,
  title,
  description,
  children,
}: {
  page: Page;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <div className={`cloud-page ${styles.banner}`} data-paused={paused}>
      <Sky compact paused={paused} />
      <div className={styles.intro}>
        <div className={styles.copy}>
          <h1>{title}</h1>
          <p>{description}</p>
          {children && <div className={styles.buttons}>{children}</div>}
        </div>
        <Illustration page={page} />
      </div>
      <PlaybackButton paused={paused} toggle={() => setPaused(!paused)} label="background animation" />
    </div>
  );
}

export function StudyLoading({ name }: { name: string }) {
  return (
    <div className={styles.loading} role="status">
      Loading {name}…
    </div>
  );
}
