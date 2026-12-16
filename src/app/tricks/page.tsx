import Link from "next/link";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import StudyIllustration from "@/components/cloud/StudyIllustration";
import { ArrowRight, Plus } from "lucide-react";
import TrickExamples from "./trick-examples";
import library from "./saved-tricks.module.css";
import { getCurrentUser } from "@/lib/auth";
import { GuestSignInButton } from "@/components/guest-auth-provider";
import { listTricks } from "@/lib/saved-tricks";
import HistoryShell from "@/app/history/history-shell";
import SavedTricks, { type SavedTrickItem } from "./saved-tricks";
import styles from "@/components/library-ui.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Saved tricks | SolvePlot",
  robots: { index: false, follow: false },
};

export default async function TricksPage() {
  const user = await getCurrentUser();
  let tricks: SavedTrickItem[] | null;
  try {
    tricks = user ? (await listTricks(user.id)).map(
      ({
        id,
        techniqueName,
        structure,
        question,
        answer,
        selection,
        problemId,
        expressions,
      }) => ({
        id,
        techniqueName,
        structure,
        question,
        answer,
        selection,
        problemId,
        expressions,
      }),
    ) : null;
  } catch {
    tricks = null;
  }

  return (
    <HistoryShell
      email={user?.email}
      avatarUrl={user?.avatarUrl}
      name={user?.name}
      authenticated={Boolean(user)}
      fullWidth
      active="tricks"
    >
      <div>
        <WorkspaceBanner tone="gold"
          title="Saved tricks"
          description={user ? "Review the calculator methods you saved from your solutions" : "Sign in to save Desmos shortcuts from your solutions"}
          illustration={<StudyIllustration subject="tricks" />}
        >
          {!user && <GuestSignInButton next="/tricks" reason="save" className={library.signIn}>
            Sign in <ArrowRight size={16} />
          </GuestSignInButton>}
          <Link href="/solve?new=1"><Plus size={16} /> New problem</Link>
        </WorkspaceBanner>
        <div className={library.collection}>
          {!user ? (
            <TrickExamples />
          ) : tricks === null ? (
            <div className={styles.empty} role="alert">
              <h2>Saved tricks couldn’t load</h2>
              <p>Try again in a moment</p>
              <a href="/tricks" className="secondaryButton">
                Retry
              </a>
            </div>
          ) : (
            <SavedTricks initial={tricks} />
          )}
        </div>
      </div>
    </HistoryShell>
  );
}
