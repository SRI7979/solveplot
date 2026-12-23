import TutorWorkspace from "./tutor-workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "SolvePlot Tutor | SolvePlot", robots: { index: false, follow: false } };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ english?: string; prompt?: string }>;
}) {
  const { english, prompt } = await searchParams;
  return <TutorWorkspace english={english} prompt={prompt} />;
}
