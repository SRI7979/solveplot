import { type CSSProperties } from "react";
import { Check, ChevronRight, CircleCheck, Flag, Target } from "lucide-react";
import styles from "./learn.module.css";

function ProgressArt({ kind }: { kind: "book" | "target" | "route" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={styles.progressArt}
      viewBox="0 0 164 108"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "book" && (
        <g transform="rotate(-12 84 56)">
          <path d="M18 33 27 27Q53 21 79 39Q105 22 133 28L144 34V87Q108 81 80 98Q53 80 18 85Z" />
          <path d="M24 30V79Q53 75 80 92Q108 74 138 80V30M80 39V91M27 27V73Q53 69 79 86Q106 69 133 74V28" />
          <path d="M37 40Q55 39 69 48M37 49Q56 48 69 57M37 58Q51 57 61 63M92 52Q102 45 111 44M92 61Q107 53 122 54" />
          <path className={styles.artAccent} d="M111 28V54L117 48 123 51V26" />
        </g>
      )}
      {kind === "target" && (
        <g>
          <g transform="rotate(-23 90 61)">
            <ellipse cx="90" cy="61" rx="37" ry="41" />
            <ellipse cx="90" cy="61" rx="28" ry="31" />
            <ellipse cx="90" cy="61" rx="18" ry="20" />
            <ellipse cx="90" cy="61" rx="8" ry="9" />
          </g>
          <path d="m81 99-4 6m26-8 5 7" />
          <path
            className={styles.artAccent}
            d="m90 61 45-41m-15 14 2-13 18-13-4 13 10-1-16 13Z"
          />
        </g>
      )}
      {kind === "route" && (
        <g>
          <path d="m12 81 41-41 17 17 32-37 50 53M2 96l46-46 14 13m2 3 37-36 40 44M23 96l25-26 17 10 36-33 15 15m-53 35 39-33 25 22" />
          <path
            strokeDasharray="3 4"
            d="m22 94 40-7q13-2 11-8t9-12l16-7q8-4 7-10l-3-17"
          />
          <path className={styles.artAccent} d="M102 32V6l18 4-9 6-9-2" />
        </g>
      )}
    </svg>
  );
}

type Item = { slug: string };
type Checkpoint = { correct: number; total: number };
type Props = {
  title: string;
  lessons: Item[];
  units: { id: string; group: string; lessons: Item[] }[];
  progress: {
    lessons: Record<string, unknown>;
    checkpoints: Record<string, Checkpoint | undefined>;
  };
  firstTry: number;
  scoredQuestions: number;
  syncLabel?: string | null;
  syncStatus?: string;
};
export default function ProgressReport({
  title,
  lessons,
  units,
  progress,
  firstTry,
  scoredQuestions,
  syncLabel,
  syncStatus,
}: Props) {
  const completed = lessons.filter(
    (lesson) => progress.lessons[lesson.slug],
  ).length;
  const accuracy = scoredQuestions
    ? Math.round((firstTry / scoredQuestions) * 100)
    : null;
  const completedCheckpoints = units.filter(
    (unit) => progress.checkpoints[unit.id],
  ).length;
  const checkpointQuestions = units.reduce(
    (sum, unit) => sum + (progress.checkpoints[unit.id]?.total ?? 0),
    0,
  );
  const checkpointCorrect = units.reduce(
    (sum, unit) => sum + (progress.checkpoints[unit.id]?.correct ?? 0),
    0,
  );

  return (
    <section className={styles.overview} aria-label={`${title} progress`}>
      <details open className={styles.report}>
        <summary>
          <span>
            {completed} of {lessons.length} lessons complete
          </span>
          <span className={styles.reportTrack} aria-hidden="true">
            {lessons.map((lesson) => (
              <i
                key={lesson.slug}
                data-complete={Boolean(progress.lessons[lesson.slug])}
              />
            ))}
          </span>
          <span className={styles.reportToggle}>
            Progress <ChevronRight size={16} />
          </span>
        </summary>
        <dl className={styles.stats}>
          <div>
            <ProgressArt kind="book" />
            <dt>
              <CircleCheck size={17} />
              Lessons finished
            </dt>
            <dd
              aria-label={`${completed} of ${lessons.length} lessons, ${Math.round((completed / lessons.length) * 100)}% complete`}
            >
              {completed}
              <span> / {lessons.length}</span>
              <small aria-hidden="true">
                {Math.round((completed / lessons.length) * 100)}%
              </small>
            </dd>
            <div
              className={styles.lessonSegments}
              role="progressbar"
              aria-label={`${title} completion`}
              aria-valuemin={0}
              aria-valuemax={lessons.length}
              aria-valuenow={completed}
            >
              {lessons.map((lesson) => (
                <i
                  key={lesson.slug}
                  data-complete={Boolean(progress.lessons[lesson.slug])}
                />
              ))}
            </div>
            <small>
              {completed === lessons.length
                ? "All lessons complete"
                : `${lessons.length - completed} lessons to go`}
            </small>
          </div>
          <div>
            <ProgressArt kind="target" />
            <dt>
              <Target size={17} />
              First-try accuracy
            </dt>
            <dd data-empty={accuracy === null}>
              {accuracy === null ? (
                "Not yet"
              ) : (
                <>
                  {accuracy}
                  <span>%</span>
                </>
              )}
            </dd>
            <div className={styles.metricTrack} aria-hidden="true">
              <span style={{ width: `${accuracy ?? 0}%` }} />
            </div>
            <small>
              {scoredQuestions
                ? `${firstTry} of ${scoredQuestions} answers without hints`
                : "No first-try results yet"}
            </small>
          </div>
          <div>
            <ProgressArt kind="route" />
            <dt>
              <Flag size={17} />
              Checkpoints finished
            </dt>
            <dd>
              {completedCheckpoints}
              <span> / {units.length}</span>
            </dd>
            <div className={styles.checkpointSegments} aria-hidden="true">
              {units.map((unit) => (
                <span
                  key={unit.id}
                  data-complete={Boolean(progress.checkpoints[unit.id])}
                >
                  {progress.checkpoints[unit.id] ? (
                    <Check size={12} />
                  ) : (
                    <span />
                  )}
                </span>
              ))}
            </div>
            <small>
              {checkpointQuestions
                ? `${checkpointCorrect} of ${checkpointQuestions} answers correct`
                : "4 questions per checkpoint"}
            </small>
          </div>
        </dl>
        <div
          className={styles.levelProgress}
          data-levels={units.length}
          style={{ "--level-count": units.length } as CSSProperties}
          aria-label="Progress by level"
        >
          {units.map((unit) => {
            const count = unit.lessons.filter(
              (lesson) => progress.lessons[lesson.slug],
            ).length;
            return (
              <div key={unit.id}>
                <span>
                  {unit.group}
                  <strong>
                    {count}/{unit.lessons.length}
                  </strong>
                </span>
                <div aria-hidden="true">
                  <i
                    style={{ width: `${(count / unit.lessons.length) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </details>
      {syncLabel && (
        <p
          className={styles.syncStatus}
          data-sync-state={syncStatus}
          role="status"
        >
          <i aria-hidden="true" />
          {syncLabel}
        </p>
      )}
    </section>
  );
}
