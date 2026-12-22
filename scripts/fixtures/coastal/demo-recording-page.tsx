// Temporary browser-review route; installed only by coastal-review-routes.mjs.
import { notFound } from "next/navigation";
import RecordingScene from "@/components/landing/recording-scene";
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <RecordingScene />;
}
