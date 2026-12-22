import LearnCatalog from "@learn/learn/learn-catalog";
import PreviewShell from "@learn/components/preview-shell";

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  const { path } = await searchParams;
  return <PreviewShell><LearnCatalog initialPath={path === "sat" ? "sat" : "desmos"} /></PreviewShell>;
}
