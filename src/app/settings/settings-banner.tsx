"use client";

import type { ReactNode } from "react";
import { CheckCircle2, Palette } from "lucide-react";
import { useAppearance } from "@/components/appearance-provider";
import { getPalette } from "@/lib/workspace-palettes";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import styles from "./settings-banner.module.css";

export default function SettingsBanner({ children }: { children: ReactNode }) {
  const { preferences } = useAppearance();
  const palette = getPalette(preferences.palette);
  const colors = palette.swatches ?? [palette.accent, palette.secondary, palette.tertiary, palette.canvas];

  return (
    <WorkspaceBanner tone="lagoon"
      title="Settings"
      description="Choose the colors, text and buttons for your workspace"
      illustration={
        <div className={styles.art}>
          <div className={styles.swatches}>
            {colors.slice(0, 4).map((color, i) => (
              <i key={i} style={{ background: color }} />
            ))}
          </div>
          <div className={styles.type}>Aa</div>
          <span className={styles.note}>
            <CheckCircle2 /> {palette.name}
          </span>
          <span className={styles.badge}>
            <Palette strokeWidth={2} />
          </span>
        </div>
      }
    >
      {children}
    </WorkspaceBanner>
  );
}
