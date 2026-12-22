import { getCurrentUser } from "@/lib/auth";
import { StudyFrame } from "@/components/cloud/StudyFrame";
import { AppearanceStudio } from "@/components/appearance-studio";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Settings | SolvePlot",
  robots: { index: false, follow: false },
};
export default async function SettingsPage() {
  const user = await getCurrentUser();
  return (
    <StudyFrame page="settings" authenticated={Boolean(user)}>
      <AppearanceStudio settings />
    </StudyFrame>
  );
}
