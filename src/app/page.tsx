import { Landing } from "@/components/cloud/App";
import "@/components/cloud/cloud.css";
import { getCurrentUser } from "@/lib/auth";
import {
  PRODUCT_STRUCTURED_DATA,
  SITE_DESCRIPTION,
  SITE_TITLE,
  jsonLd,
  publicPageMetadata,
} from "@/lib/site-metadata";

export const metadata = publicPageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function Page() {
  const user = await getCurrentUser();
  return (
    <div className="cloud-page">
      <Landing authenticated={Boolean(user)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(PRODUCT_STRUCTURED_DATA) }}
      />
    </div>
  );
}
