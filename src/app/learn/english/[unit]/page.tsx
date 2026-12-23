import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { englishUnits } from "@/content/english-lessons";
import EnglishReader from "../../english-reader";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Reading and Writing | SolvePlot",
  robots: { index: false, follow: false },
};

export default async function EnglishLessonPage({
  params,
}: {
  params: Promise<{ unit: string }>;
}) {
  const { unit } = await params;
  if (!englishUnits.some((item) => item.slug === unit)) notFound();
  const user = await getCurrentUser();
  const scope = user ? "user:" + user.id : "guest";
  return <EnglishReader key={scope + unit} slug={unit} scope={scope} />;
}
