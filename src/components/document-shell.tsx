import type { ReactNode } from "react";
import { PRODUCT_UPDATES } from "@/content/product-updates";
import { EDUCATIONAL_GUIDES, guideHref } from "@/content/educational-guides";
import DocumentShellClient, { type DocumentPage } from "./document-shell-client";

// Send only the search index to the browser, not every guide and release body.
const pages: readonly DocumentPage[] = [
  ...EDUCATIONAL_GUIDES.map(guide => ({ href: guideHref(guide), title: guide.title, kind: "Guide" as const, keywords: `${guide.shortTitle} ${guide.slug}` })),
  ...PRODUCT_UPDATES.map(update => ({ href: `/updates/${update.id}`, title: update.title, kind: "Update" as const, keywords: `${update.category} ${update.id}` })),
];

export default function DocumentShell({ children, section }: { children: ReactNode; section: "guides" | "updates"; title?: string }) {
  return <DocumentShellClient section={section} pages={pages}>{children}</DocumentShellClient>;
}
