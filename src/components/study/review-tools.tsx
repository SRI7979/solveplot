"use client";
import {blockFeature} from "@/components/preview-actions";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleX,
  BookOpenText,
  Calculator,
  ListChecks,
  ChartColumn,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Clock3,
  Flame,
  NotebookPen,
  Target,
  Timer,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import StudyMenu from "@/components/cloud/StudyMenu";
import { filterIcons } from "@/components/cloud/study-icons";
import MathText from "@/components/math-text";
import ReviewQuestion from "./review-question";
import { RemixButton } from "./remix-button";
import AskCoach from "./ask-coach";
import { StudyIntro } from "./study-buddy";
import { summarize, type Item, type Result } from "@/lib/study-tools";
import { dateKey, plusDays } from "@/lib/study-plan";
import {
  estimate,
  missedItems,
  studyDays,
  streak,
  tutorDraft,
  reasons,
  type Notes,
} from "@/lib/practice-insights";
import { useStudyData } from "./use-study-data";
import s from "./study.module.css";
import c from "./review-tools.module.css";
type Props = {
  scope: string;
  tool: "analysis" | "mistakes";
  events: Result[];
  pool: Item[];
  today: string;
};
const launch = (id: string) => "/study/sets?question=" + encodeURIComponent(id);
const fmt = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
function countLabel(n: number, singular: string) {
  return n + " " + singular + (n === 1 ? "" : "s");
}
function Formatted({ q, children }: { q: Item; children: string }) {
  return q.subject === "Math" && !q.id.startsWith("variant-") ? <MathText>{children}</MathText> : children;
}
function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className={c.metric}>
      <Icon aria-hidden />
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
function Tabs({
  items,
  value,
  set,
  label,
}: {
  items: string[];
  value: string;
  set: (v: string) => void;
  label: string;
}) {
  return (
    <div className={s.switcher} role="group" data-slide-track="" aria-label={label}>
      {items.map((v) => (
        <button type="button" key={v} aria-pressed={value === v} onClick={() => set(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
function ReviewFilter({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <StudyMenu
      label={label}
      value={value}
      displayLabel={value}
      options={items.map((value) => ({ value, icon: filterIcons[value] }))}
      onSelect={change}
    />
  );
}
function Empty({ title, children, reset }: { title: string; children: string; reset?: () => void }) {
  return (
    <div className={c.empty}>
      <NotebookPen size={32} aria-hidden />
      <h2>{title}</h2>
      <p>{children}</p>
      <div className={s.row}>
        {reset ? (
          <button className={s.button} onClick={reset}>
            <RotateCcw size={15} />
            Reset filters
          </button>
        ) : (
          <>
            <Link prefetch={false} className={s.action} href="/study/sets">
              Build a practice set <ArrowRight size={16} />
            </Link>
            <Link prefetch={false} className={s.pill} href="/question-bank">
              Question bank
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
export default function ReviewTools(props: Props) {
  const valid = new Set(props.pool.map((q) => q.id));
  const data = { ...props, events: props.events.filter((e) => valid.has(e.id)) };
  return (
    <div className={c.layout}>
      {props.tool === "analysis" ? <Analysis {...data} /> : <Notebook {...data} />}
    </div>
  );
}
function Analysis({ today, pool, events, scope }: Props) {
  const [subject, filter] = useState("All");
  const [selected, select] = useState(today);
  const [period, setPeriod] = useState("14");
  const index = new Map(pool.map((q) => [q.id, q]));
  const log = events.filter((e) => subject === "All" || index.get(e.id)?.subject === subject);
  const right = log.filter((e) => e.correct).length;
  const timed = log.filter((e) => typeof e.seconds === "number");
  const days = studyDays(log, today, Number(period));
  const peak = Math.max(1, ...days.map((d) => d.total));
  const current = days.find((d) => d.date === selected) ?? days[days.length - 1];
  const skills = summarize(pool, log);
  const recent = log.slice(-10);
  const [notes] = useStudyData<Notes>(scope, "mistake-notes", {});
  const errors = missedItems(log, notes, today);
  const daily = days[days.length - 1];
  const focus = skills.find((skill) => skill.right < skill.total);
  return (
    <>
      <StudyIntro
        pose="analysis"
        title={
          daily.total
            ? daily.right + " of " + daily.total + " correct today"
            : log.length
              ? "Ready for another round?"
              : "See where to focus"
        }
      >
        {focus
          ? "Review " +
            focus.name.toLowerCase() +
            " next. You got " +
            focus.right +
            " of " +
            focus.total +
            " right on this skill."
          : log.length
            ? "Try a harder set to check how well your method holds up under time pressure."
            : "Answer a few questions to see your accuracy, pace and the skills worth revisiting."}
      </StudyIntro>
      <div className={s.spread}>
        <h2>Overview</h2>
        <Tabs label="Subject" items={["All", "Math", "English"]} value={subject} set={filter} />
      </div>
      <div className={c.stats}>
        <Metric
          icon={ListChecks}
          label="Questions checked"
          value={log.length}
          detail={countLabel(new Set(log.map((e) => e.id)).size, "distinct question")}
        />
        <Metric
          icon={Target}
          label="Accuracy"
          value={log.length ? Math.round((100 * right) / log.length) + "%" : "—"}
          detail={right + " correct in " + countLabel(log.length, "check")}
        />
        <Metric
          icon={Timer}
          label="Average pace"
          value={
            timed.length
              ? Math.round(timed.reduce((n, e) => n + (e.seconds ?? 0), 0) / timed.length) + "s"
              : "—"
          }
          detail={countLabel(timed.length, "timed response")}
        />
        <Metric
          icon={Flame}
          label="Current streak"
          value={countLabel(streak(log, today), "day")}
          detail={studyDays(log, today, 7).filter((d) => d.total > 0).length + " of 7 days active"}
        />
      </div>
      <div className={c.split + " " + c.overview}>
        <section className={c.panel + " " + c.wrap}>
          <div className={s.spread}>
            <h2>Daily practice</h2>
            <StudyMenu
              label="Chart period"
              displayLabel={"Last " + period + " days"}
              value={period}
              onSelect={setPeriod}
              icon={<Clock3 size={16} />}
              options={[
                { value: "7", label: "Last 7 days", icon: Clock3 },
                { value: "14", label: "Last 14 days", icon: ChartColumn },
                { value: "30", label: "Last 30 days", icon: ChartNoAxesCombined },
              ]}
            />
          </div>
          {!days.some((d) => d.total) ? (
            <div className={c.zero}>
              <ChartNoAxesCombined size={24} />
              <span>Your daily chart will appear after you check an answer.</span>
              <Link prefetch={false} href="/study/sets" className={s.mutedLink}>
                Create a practice set <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <>
              <div className={c.key}>
                <span>Correct</span>
                <span>Incorrect</span>
              </div>
              <div className={c.graph} data-period={period}>
                {days.map((d) => (
                  <button
                    key={d.date}
                    aria-label={fmt(d.date) + ", " + countLabel(d.total, "check")}
                    aria-pressed={current.date === d.date}
                    data-empty={!d.total}
                    onFocus={() => select(d.date)}
                    onMouseEnter={() => select(d.date)}
                    onClick={() => select(d.date)}
                  >
                    <b style={{ height: (d.total / peak) * 78 + "%" }}>
                      <i style={{ height: (d.total ? (100 * d.right) / d.total : 0) + "%" }} />
                    </b>
                    <span>{Number(d.date.slice(8))}</span>
                  </button>
                ))}
              </div>
              <p className={c.chartReadout}>
                {fmt(current.date)} · {current.right} correct out of {countLabel(current.total, "check")}
              </p>
            </>
          )}
        </section>
        <section className={c.panel + " " + c.focus}>
          <h3>
            <Target size={20} />
            Where to focus
          </h3>
          {skills.length && skills[0].right < skills[0].total ? (
            <>
              <strong>{skills[0].name}</strong>
              <p className={s.muted}>
                {skills[0].right} of {skills[0].total} correct. Try the missed question again before moving to
                a new skill.
              </p>
              <Link prefetch={false} href={launch(skills[0].id)} className={s.action}>
                Practice this skill <ArrowRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <div className={c.nextStep}>
                <strong>Try two short modules</strong>
                <p className={s.muted}>
                  Your first six answers set the difficulty of the next six. Review your results to choose a
                  skill to practice.
                </p>
              </div>
              <Link prefetch={false} className={s.action} href="/study/adaptive">
                Try adaptive practice <ArrowRight size={16} />
              </Link>
            </>
          )}
        </section>
      </div>
      {log.length > 0 && (
        <section className={c.group}>
          <h2>Skill breakdown</h2>
          <div className={c.list}>
            {skills.map((row, i) => (
              <div key={row.subject + row.name} className={c.entry}>
                <span className={c.rank}>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{row.name}</strong>
                  <p className={s.muted}>
                    {row.subject} · {row.right} of {row.total} correct
                  </p>
                </div>
                <div className={c.bar}>
                  <i style={{ width: (100 * row.right) / row.total + "%" }} />
                </div>
                <strong>{Math.round((100 * row.right) / row.total)}%</strong>
                <Link prefetch={false} href={launch(row.id)} className={s.pill} aria-label={"Practice " + row.name}>
                  Practice <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className={c.group}>
        <h2>Practice score estimate</h2>
        <div className={c.scores}>
          {["Math", "English"].map((sub) => {
            const { score, count } = estimate(events.filter((e) => index.get(e.id)?.subject === sub));
            return (
              <Metric
                key={sub}
                icon={sub === "Math" ? Calculator : BookOpenText}
                label={sub}
                value={score ? score + " / 800" : "—"}
                detail={
                  score
                    ? count + " distinct questions"
                    : countLabel(12 - count, "more distinct question") + " needed"
                }
              />
            );
          })}
        </div>
        <p className={s.muted}>
          Based on your latest 12–40 distinct questions per subject, across all practice. This is a rough
          linear estimate. Actual SAT scoring varies.
        </p>
      </section>
      {!!log.length && (
        <div className={c.pair}>
          <div className={c.panel + " " + c.wrap}>
            <h3>
              <ChartColumn size={19} />
              By difficulty
            </h3>
            {["Easy", "Medium", "Hard"].map((level) => {
              const sample = log.filter((e) => index.get(e.id)?.difficulty === level);
              return (
                <div key={level} className={s.spread}>
                  {level}
                  <small>
                    {sample.filter((e) => e.correct).length} / {sample.length} correct
                  </small>
                </div>
              );
            })}
          </div>
          <div className={c.panel + " " + c.wrap}>
            <h3>
              <NotebookPen size={19} />
              Mistake patterns
            </h3>
            {!errors.length && <p className={s.muted}>No missed questions for this subject.</p>}
            {[...reasons, "Unsorted"].map((r) => {
              const count = errors.filter((e) => (notes[e.id]?.reason || "Unsorted") === r).length;
              return count ? (
                <div key={r} className={s.spread}>
                  {r}
                  <strong>{count}</strong>
                </div>
              ) : null;
            })}
            <Link prefetch={false} className={s.mutedLink} href="/study/mistakes">
              Review notebook <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}
      {!!recent.length && (
        <AskCoach
          key={subject}
          label={"Review my last " + countLabel(recent.length, "answer")}
          question={
            "Review these recent SAT practice checks. Identify one pattern and give a concrete study drill. " +
            recent.map((e) => index.get(e.id)?.skill + " " + (e.correct ? "correct" : "missed")).join(", ")
          }
        />
      )}
      <p className={c.caption}>
        Includes Question Bank checks and practice sessions. For timed test scores, open the results in
        Practice tests.
      </p>
    </>
  );
}
function Notebook({ scope, pool, events, today }: Props) {
  const [notes, save] = useStudyData<Notes>(scope, "mistake-notes", {});
  const [filter, set] = useState("Open");
  const all = missedItems(events, notes, today);
  const [subject, changeSubject] = useState("Both subjects");
  const [difficulty, changeDifficulty] = useState("All levels");
  const byId = new Map(pool.map((q) => [q.id, q]));
  const filtered = all.filter((e) => {
    const q = byId.get(e.id)!;
    return (
      (subject === "Both subjects" || q.subject === subject) &&
      (difficulty === "All levels" || q.difficulty === difficulty)
    );
  });
  const groups = {
    Open: filtered.filter((e) => !e.done),
    Due: filtered.filter((e) => e.dueNow),
    Reviewed: filtered.filter((e) => e.done),
  };
  const visible = groups[filter as keyof typeof groups];
  return (
    <>
      <StudyIntro
        pose="mistakes"
        title={
          groups.Due.length
            ? countLabel(groups.Due.length, "question") + " due for review"
            : "Make your next attempt count"
        }
      >
        Try the question again before reading the explanation. Leave yourself a note about the step that
        changed your answer.
      </StudyIntro>
      <div role="group" aria-label="Review status" className={c.tabs}>
        {Object.entries(groups).map(([key, list]) => (
          <button key={key} aria-pressed={key === filter} onClick={() => set(key)}>
            {key}
            <span>{list.length}</span>
          </button>
        ))}
      </div>
      <div className={s.row}>
        <ReviewFilter
          label="Subject"
          items={["Both subjects", "Math", "English"]}
          value={subject}
          change={changeSubject}
        />
        <ReviewFilter
          label="Difficulty"
          items={["All levels", "Easy", "Medium", "Hard"]}
          value={difficulty}
          change={changeDifficulty}
        />
      </div>
      {!visible.length ? (
        <Empty
          title={
            !all.length
              ? "No missed questions yet"
              : !filtered.length
                ? "No questions match these filters"
                : filter === "Due"
                  ? "You’re caught up"
                  : filter === "Reviewed"
                    ? "No reviewed questions yet"
                    : "Nothing left to revisit"
          }
          reset={
            all.length && !filtered.length
              ? () => {
                  changeSubject("Both subjects");
                  changeDifficulty("All levels");
                  set("Open");
                }
              : undefined
          }
        >
          {!all.length
            ? "Questions you miss in the bank or during practice appear here. Add a note and choose when to try again."
            : !filtered.length
              ? "Try another subject or difficulty."
              : filter === "Reviewed"
                ? "Mark a question as reviewed once you can explain the answer."
                : "Your next review will appear here when it’s due."}
        </Empty>
      ) : (
        <section className={c.notebook} aria-label="Your questions">
          {visible.map((e, index) => {
            const q = byId.get(e.id)!;
            const Icon = filterIcons[q.subject];
            const note = notes[e.id] ?? {};
            const update = (patch: Partial<typeof note>) =>
              save((prev) => ({ ...prev, [q.id]: { ...prev[q.id], ...patch } }));
            return (
              <details key={q.id}>
                <summary>
                  <div>
                    <div className={c.chips}>
                      <span>
                        <Icon aria-hidden size={14} />
                        {q.subject}
                      </span>
                      <span className={c.level} data-level={q.difficulty}>
                        {q.difficulty}
                      </span>
                      {e.done ? (
                        <span className={c.done}>
                          <Check size={14} />
                          Reviewed
                        </span>
                      ) : (
                        <span className={c.missed}>
                          <CircleX size={13} />
                          Incorrect
                        </span>
                      )}
                      {note.reason && <small>{note.reason}</small>}
                    </div>
                    <div className={c.preview}>
                      <Formatted q={q}>{q.passage ?? q.prompt}</Formatted>
                    </div>
                    <small>
                      {q.skill} · {fmt(dateKey(new Date(e.at)))}
                    </small>
                  </div>
                  {!e.done && (
                    <small className={c.due}>
                      <Clock3 size={14} />
                      {e.dueNow ? "Due now" : fmt(e.due)}
                    </small>
                  )}
                  <ChevronDown size={17} />
                </summary>
                <div className={c.wrap}>
                  <ReviewQuestion item={q} number={index + 1} given={e.given} />
                  {e.given && (
                    <div className={c.answers}>
                      <div>
                        <span>
                          <CircleX size={15} />
                          Your answer
                        </span>
                        <Formatted q={q}>{e.given}</Formatted>
                      </div>
                      <div>
                        <span>
                          <Check size={16} />
                          Correct answer
                        </span>
                        <Formatted q={q}>{q.answer}</Formatted>
                      </div>
                    </div>
                  )}
                  <details>
                    <summary>
                      See explanation <ChevronDown size={16} />
                    </summary>
                    <div className={c.wrap}>
                      {!e.given && (
                        <strong>
                          <Formatted q={q}>{q.answer}</Formatted>
                        </strong>
                      )}
                      <Formatted q={q}>{q.why}</Formatted>
                    </div>
                  </details>
                  <div className={s.row}>
                    <strong>What went wrong?</strong>
                    {reasons.map((reason) => (
                      <button
                        key={reason}
                        className={s.pill}
                        aria-pressed={note.reason === reason}
                        onClick={() => update({ reason: note.reason === reason ? undefined : reason })}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                  <label>
                    What will you do differently?
                    <textarea
                      rows={2}
                      maxLength={600}
                      className={c.field}
                      value={note.note || ""}
                      onChange={(a) => update({ note: a.target.value })}
                    />
                  </label>
                  <div className={s.row}>
                    <Clock3 size={16} aria-hidden /> Review in{" "}
                    {[1, 3, 7].map((n) => (
                      <button
                        key={n}
                        className={s.pill}
                        aria-pressed={!e.done && e.due === plusDays(today, n)}
                        onClick={() => !blockFeature("retries") && update({ due: plusDays(today, n), masteredAt: undefined })}
                      >
                        {n} {n === 1 ? "day" : "days"}
                      </button>
                    ))}
                  </div>
                  <div className={s.row}>
                    <Link prefetch={false} href={launch(q.id)} className={s.action}>
                      Retry <RotateCcw size={16} />
                    </Link>
                    <RemixButton item={q} />
                    <button
                      className={s.button}
                      onClick={() =>
                        update({ masteredAt: e.done ? undefined : new Date().toISOString(), due: undefined })
                      }
                    >
                      {e.done ? "Reopen" : "Mark reviewed"}
                    </button>
                  </div>
                  <AskCoach question={tutorDraft(q, "mistake", e.given)} label="Explain my mistake" />
                </div>
              </details>
            );
          })}
        </section>
      )}
    </>
  );
}
