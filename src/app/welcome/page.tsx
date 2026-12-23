import { Landing } from "@/components/cloud/App";
import "@/components/cloud/cloud.css";
import { SITE_DESCRIPTION, SITE_TITLE, publicPageMetadata } from "@/lib/site-metadata";

export const metadata = publicPageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default function Page() {
  return (
    <div className="cloud-page">
      <Landing />
    </div>
  );
}
