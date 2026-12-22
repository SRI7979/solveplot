import type { Metadata } from "next";
import type { ReactNode } from "react";
import PrivacyAnalytics from "@/components/privacy-analytics";
import ThemeProvider from "@/components/theme-provider";
import AppearanceProvider from "@/components/appearance-provider";
import { workspaceFonts } from "@/components/workspace-fonts";
import { BRAND } from "@/lib/brand";
import { SITE_METADATA } from "@/lib/site-metadata";
import { DEFAULT_THEME, THEME_INIT_SCRIPT } from "@/lib/theme";
import "katex/dist/katex.min.css";
import "./globals.css";
import "@/components/cloud/flyouts.css";
import "./solve/solver-ui.css";
import "@/components/raised-buttons.css";
import "@/components/app-controls.css";
import RaisedButtonFeedback from "@/components/raised-buttons";
import WorkspaceAccountProvider, { PostHogUserIdentity } from "@/components/workspace-account-provider";
import GuestAuthProvider from "@/components/guest-auth-provider";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  ...SITE_METADATA,
  title: BRAND.name,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" data-theme={DEFAULT_THEME} className={workspaceFonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <PostHogUserIdentity user={user} />
        <RaisedButtonFeedback />
        <ThemeProvider>
          <AppearanceProvider>
            <WorkspaceAccountProvider><GuestAuthProvider>{children}</GuestAuthProvider></WorkspaceAccountProvider>
          </AppearanceProvider>
        </ThemeProvider>
        <PrivacyAnalytics />
      </body>
    </html>
  );
}
