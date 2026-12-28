"use client";

import Link from "next/link";
import { CreditCard } from "lucide-react";
import type { ReactNode } from "react";
import { useAppearance } from "@/components/appearance-provider";
import { getPalette } from "@/lib/workspace-palettes";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";

export default function SettingsBanner({ children }: { children: ReactNode }) {
  const { preferences } = useAppearance();
  const palette = getPalette(preferences.palette);

  return (
    <WorkspaceBanner
      scene="settings"
      title="Settings"
      description={"Choose your workspace colors, text and buttons. Current palette · " + palette.name}
    >
      {children}
      {process.env.NODE_ENV === "development" && <Link prefetch={false} href="/plans"><CreditCard size={16} /> Plans & billing</Link>}
    </WorkspaceBanner>
  );
}
