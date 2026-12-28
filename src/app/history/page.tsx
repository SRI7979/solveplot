import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { listProblems } from "@/lib/problem-history";
import { ArrowLeft, ArrowRight } from "lucide-react";
import HistoryList from "./history-list";
import HistoryShell from "./history-shell";
import HistoryFrame from "./history-frame";
import styles from "./history.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "History | SolvePlot",
  robots: { index: false, follow: false },
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  const requestedPage = typeof query.page === "string" && /^\d+$/.test(query.page) ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(10_000, requestedPage)) : 1;
  // Provider errors and credentials stay out of the rendered page.
  let result: Awaited<ReturnType<typeof listProblems>> | null;
  try {
    result = user ? await listProblems(user.id, page) : null;
  } catch {
    result = null;
  }

  return (
    <HistoryShell
      fullWidth
      active="history"
      authenticated={Boolean(user)}
      email={user?.email}
      avatarUrl={user?.avatarUrl}
      name={user?.name}
    >
      <HistoryFrame authenticated={Boolean(user)}>
        {!user ? (
          <HistoryList />
        ) : !result ? (
          <div className={styles.empty} role="alert">
            <h2>We couldn’t load your history</h2>
            <p>Your saved questions are still in your account</p>
            <a href={`/history?page=${page}`}>Try again</a>
          </div>
        ) : result.problems.length === 0 ? (
          <div className={styles.empty}>
            <h2>{page === 1 ? "No saved questions yet" : "No questions on this page"}</h2>
            <p>
              {page === 1 ? "Solve a question and it will appear here" : "Go back to your latest questions"}
            </p>
            <Link prefetch={false} href={page === 1 ? "/solve" : "/history"}>
              {page === 1 ? "Open solver" : "Back to history"} <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            <HistoryList key={page} problems={result.problems} />
            {(page > 1 || result.hasMore) && (
              <nav className={styles.pagination} aria-label="History pages">
                {page > 1 && (
                  <Link prefetch={false} href={`/history?page=${page - 1}`}>
                    <ArrowLeft size={15} /> Previous
                  </Link>
                )}
                <span>Page {page}</span>
                {result.hasMore && (
                  <Link prefetch={false} href={`/history?page=${page + 1}`}>
                    Next <ArrowRight size={15} />
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </HistoryFrame>
    </HistoryShell>
  );
}
