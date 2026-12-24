import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import PrivacyAnalytics from "@/components/privacy-analytics";
import ThemeProvider from "@/components/theme-provider";
import AppearanceProvider from "@/components/appearance-provider";
import { workspaceFonts } from "@/components/workspace-fonts";
import { BRAND } from "@/lib/brand";
import { SITE_METADATA } from "@/lib/site-metadata";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./solve/solver-ui.css";
import "@/components/raised-buttons.css";
import "@/components/app-controls.css";
import "@/components/cloud/flyouts.css";
import KeyboardViewport from "@/components/keyboard-viewport";
import RaisedButtonFeedback from "@/components/raised-buttons";
import WorkspaceAccountProvider from "@/components/workspace-account-provider";
import PreviewGuard from "@/components/preview-guard";
import GuestAuthProvider from "@/components/guest-auth-provider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

// Carry existing browser preferences into the renamed keys before the first paint.
// The previous prefix is retained only for this migration.
const themeInit = `(()=>{try{for(const [storage,keys] of [[localStorage,["theme","sidebar-collapsed"]],[sessionStorage,["appearance","solver:split"]]]){for(const key of keys){if(storage.getItem("solveplot-"+key)===null){const previous=storage.getItem("desmo-"+key);if(previous!==null)storage.setItem("solveplot-"+key,previous)}}}const value=localStorage.getItem("solveplot-theme");const dark=value==="system"?matchMedia("(prefers-color-scheme: dark)").matches:value!=="light";document.documentElement.dataset.theme=dark?"dark":"light"}catch{document.documentElement.dataset.theme="dark"}})()`;

export const metadata: Metadata = {
  ...SITE_METADATA,
  title: BRAND.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={workspaceFonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <KeyboardViewport />
        <RaisedButtonFeedback />
        <ThemeProvider>
          <AppearanceProvider>
            <WorkspaceAccountProvider><GuestAuthProvider>{(process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_PAID_PLANS==="1") ? <Suspense fallback={null}><PreviewGuard>{children}</PreviewGuard></Suspense> : children}</GuestAuthProvider></WorkspaceAccountProvider>
          </AppearanceProvider>
        </ThemeProvider>
        <PrivacyAnalytics />
      </body>
    </html>
  );
}
