import { getCloudflareContext } from "@opennextjs/cloudflare";

export function workerImages() {
  if (process.env.SOLVEPLOT_WORKER !== "1") return null;
  const images = getCloudflareContext().env.IMAGES;
  if (!images) throw new Error("Missing image binding");
  return images;
}

export function stream(bytes: Buffer) {
  return new Blob([Uint8Array.from(bytes)]).stream();
}
