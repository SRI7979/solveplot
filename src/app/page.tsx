import { redirect } from "next/navigation";
import { Landing } from "@/components/cloud/App";
import "@/components/cloud/cloud.css";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_AUTH_DESTINATION } from "@/lib/auth-redirect";
import {
  PRODUCT_STRUCTURED_DATA,
  SITE_DESCRIPTION,
  SITE_TITLE,
  jsonLd,
  publicPageMetadata,
} from "@/lib/site-metadata";

export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function Page({ searchParams }: { searchParams: Promise<{ landing?: string }> }) {
  // An explicit home link should still open the public site for signed-in users.
  if ((await searchParams).landing !== "1" && await getCurrentUser()) redirect(DEFAULT_AUTH_DESTINATION);

  return (
    <div className="cloud-page">
      <Landing />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(PRODUCT_STRUCTURED_DATA) }}
      />
    </div>
  );
}
