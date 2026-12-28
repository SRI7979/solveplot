"use client";
import {usePreview} from "@/components/plan-simulation";
import {locked} from "@/lib/billing/preview-gates";
import { PlanBadge } from "@/components/plan-badge";
import {blockFeature} from "@/components/preview-actions";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  BookOpenText,
  Calculator,
  CalendarCheck,
  CalendarSync,
  CircleCheck,
  RotateCcw,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronRight,
  ChevronLeft,
  Clock3,
  Crosshair,
  Plus,
  PenLine,
  ArrowUpRight,
  MessagesSquare,
  Trash2,
  X,
} from "lucide-react";
import { dateKey, distance, plusDays, schedule } from "@/lib/study-plan";
import { usePracticeLog } from "@/components/study/use-practice-log";
import type { Result } from "@/lib/study-tools";
import {
  weeklyReview,
  taskId,
  type SkillRef,
  type Notes,
  type ReviewSchedule,
  type ReviewSlot,
} from "@/lib/practice-insights";
import { useStudyData } from "@/components/study/use-study-data";
import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import s from "@/components/study/study.module.css";
import p from "./planner.module.css";
import type { Plan } from "./study-planner";

const views = [
  { name: "Focus", icon: Crosshair },
  { name: "Week", icon: CalendarRange },
  { name: "Month", icon: CalendarDays },
] as const;
type View = (typeof views)[number]["name"];
type Task = { id: string; name: string; time: number; subject: string; href?: string; done: boolean };
type Extra = Task & { key: string };
const date = (key: string) => new Date(key + "T12:00:00");
const label = (
  key: string,
  options: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" },
) => date(key).toLocaleDateString("en-US", options);
const monthStart = (key: string) => key.slice(0, 8) + "01";
function nextMonth(key: string, delta: number) {
  const first = date(monthStart(key));
  first.setMonth(first.getMonth() + delta);
  return dateKey(first);
}

function Landscape() {
  return (
    <svg aria-hidden className={p.landscape} viewBox="0 0 1300 180" preserveAspectRatio="none">
      <defs>
        <linearGradient id="skyFade" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#67c0fc" />
          <stop offset=".7" stopColor="#d5efff" />
          <stop offset="1" stopColor="#f3faff" />
        </linearGradient>
        <radialGradient id="skyGlow">
          <stop stopColor="#ffffed" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <path id="pine" d="M0 0l-6 13h3l-6 9h4l-7 12h24L5 22h4l-6-9h3Z" />
      </defs>
      <path fill="url(#skyFade)" d="M0 0H1300V180H0Z" />
      <ellipse fill="url(#skyGlow)" cx="315" cy="84" rx="360" ry="140" />
      <g fill="white" opacity=".72">
        <path d="M-10 58C35 51 52 60 86 49Q125 31 176 49Q207 57 252 56L278 61H-10Z" />
        <path d="M800 73Q854 64 863 57Q887 34 918 47Q956 11 1002 41Q1024 32 1046 47Q1076 45 1123 67Z" />
      </g>
      <path
        fill="#8fc4ee"
        d="M0 77L128 54L239 72L349 104L473 82L579 111L803 64L940 104L998 82L1096 85L1228 50L1300 68V180H0Z"
      />
      <path
        fill="#6faade"
        d="M0 62Q82 78 158 77Q177 75 271 109Q549 144 746 90L850 104L1005 79L1096 99L1300 56V180H0Z"
      />
      <path fill="#4188c7" d="M0 71C138 93 210 152 410 150Q733 175 1000 110C1115 86 1200 94 1300 51V180H0Z" />
      <g fill="#4188c7">
        {[0, 12, 27, 41, 56, 69, 85, 113, 1195, 1217, 1229, 1245, 1256, 1269, 1281, 1296].map((x, i) => (
          <use
            key={x}
            href="#pine"
            transform={
              "translate(" +
              x +
              " " +
              (x < 200 ? 56 + x * 0.27 : 44 + (1300 - x) * 0.24) +
              ") scale(" +
              (0.45 + ((i * 3) % 8) * 0.055) +
              ")"
            }
          />
        ))}
      </g>
    </svg>
  );
}

function Calendar({
  month,
  onMove,
  today,
  chosen,
  onChoose,
  tasks,
  test,
  large = false,
}: {
  month: string;
  onMove: (key: string) => void;
  today: string;
  chosen: string;
  onChoose: (key: string) => void;
  tasks: (key: string) => Task[];
  test?: string;
  large?: boolean;
}) {
  const first = monthStart(month),
    offset = date(first).getDay();
  const length = Math.ceil((offset + distance(first, nextMonth(first, 1))) / 7) * 7;
  return (
    <section className={p.calendar} data-large={large} aria-label="Study calendar">
      <header>
        <h2>{label(first, { month: "long", year: "numeric" })}</h2>
        <div className={p.actions}>
          <button aria-label="Previous month" onClick={() => onMove(nextMonth(first, -1))}>
            <ChevronLeft size={18} />
          </button>
          <button aria-label="Next month" onClick={() => onMove(nextMonth(first, 1))}>
            <ChevronRight size={18} />
          </button>
        </div>
      </header>
      <div className={p.month}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <span key={day}>{large ? day : day[0]}</span>
        ))}
        {Array.from({ length }, (_, i) => {
          const key = plusDays(first, i - offset);
          const dayTasks = tasks(key);
          const titles =
            key === test ? ["SAT test day", ...dayTasks.map((t) => t.name)] : dayTasks.map((t) => t.name);
          return (
            <button
              type="button"
              data-outside={monthStart(key) !== first}
              aria-pressed={key === chosen}
              aria-current={key === today ? "date" : undefined}
              key={key}
              onClick={() => onChoose(key)}
              aria-label={[label(key), ...titles].join(", ")}
            >
              <span>{date(key).getDate()}</span>
              <span className={p.dots}>
                {key === test && <i data-subject="Test" />}
                {[...new Set(dayTasks.map((t) => t.subject))].map((sub) => (
                  <i key={sub} data-subject={sub} />
                ))}
              </span>
              {large && titles.length > 0 && (
                <small>
                  {titles[0]}
                  {titles.length > 1 ? " +" + (titles.length - 1) : ""}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

type ReviewDay = {
  day: string;
  id: string;
  original: ReviewSlot & { time: number };
  current?: ReviewSlot;
  suggested?: ReviewSlot;
};

function AdaptiveReview({ days, adapt }: { days: ReviewDay[]; adapt: (reset: boolean) => void }) {
  const planned = days.filter((d) => d.current).length;
  const hasSuggestions = days.some((d) => d.suggested);
  const changes = hasSuggestions
    ? days.filter((d) => d.suggested?.href !== d.current?.href || d.suggested?.name !== d.current?.name)
        .length
    : 0;
  const status = changes
    ? changes + (planned ? (changes === 1 ? " change" : " changes") : " suggested")
    : planned
      ? planned + " planned"
      : "Next 7 days";
  return (
    <details className={p.adapt}>
      <summary onClick={e => { if (blockFeature("planner")) e.preventDefault(); }}>
        <CalendarSync size={19} aria-hidden="true" />
        Adaptive review <PlanBadge feature="planner" />
        <span aria-live="polite" data-active={!!changes || !!planned}>
          {status}
        </span>
        <ChevronRight size={17} aria-hidden="true" />
      </summary>
      <div className={p.reviewBody}>
        <p>
          {changes
            ? "Swap upcoming tasks for missed questions and unfinished practice. Your daily study time stays the same."
            : planned
              ? "These reviews are on your calendar for the next seven days."
              : "When you miss a question or skip a session, you’ll see a suggested time to revisit it here."}
        </p>
        {days.length > 0 && (
          <ul
            className={p.reviewList}
            aria-label={changes ? "Proposed schedule changes" : "Scheduled reviews"}
          >
            {days.map(({ id, day, original, current, suggested }) => {
              const target = changes ? (suggested ?? original) : (current ?? original);
              const plannedTask = current ?? original;
              const changed = plannedTask.href !== target.href || plannedTask.name !== target.name;
              const Icon =
                target.subject === "Math"
                  ? Calculator
                  : target.subject === "English"
                    ? BookOpenText
                    : CalendarCheck;
              return (
                <li key={id}>
                  <time dateTime={day}>
                    {label(day, { weekday: "short", month: "short", day: "numeric" })}
                  </time>
                  <Icon size={18} data-subject={target.subject} aria-label={target.subject} />
                  <div>
                    <strong>{target.name}</strong>
                    {changed ? (
                      <small>Replaces {plannedTask.name}</small>
                    ) : (
                      <small className={p.scheduled}>
                        <CircleCheck size={13} aria-hidden="true" /> Scheduled
                      </small>
                    )}
                  </div>
                  <span className={p.duration}>
                    <Clock3 size={14} aria-hidden="true" />
                    {original.time} min
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <div className={p.reviewActions}>
          {!!changes && (
            <button type="button" className={s.action} onClick={() => adapt(false)}>
              <CalendarCheck size={16} aria-hidden="true" />
              {planned ? "Update week" : "Apply to my week"}
            </button>
          )}
          {!!planned && (
            <button type="button" className={s.pill} onClick={() => adapt(true)}>
              <RotateCcw size={15} aria-hidden="true" />
              Restore schedule
            </button>
          )}
          <Link prefetch={false} className={s.mutedLink} href="/study/analysis">
            Practice analysis <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </details>
  );
}

export default function Agenda({
  skills,
  today,
  scope,
  plan,
  edit,
  toggle,
}: {
  today: string;
  scope: string;
  skills: SkillRef[];
  plan: Plan | null;
  edit: () => void;
  toggle: (id: string) => void;
}) {
  const [view, show] = useState<View>("Focus");
  const [dateOverride, setDay] = useState("");
  const selected = dateOverride || today;
  const [monthOverride, setMonth] = useState("");
  const month = monthOverride || selected;
  const [extra, save] = useStudyData<Extra[]>(scope, "extra-sessions", []);
  const basic = locked(usePreview(),"planner");
  const [savedReviews, updateReviews] = useStudyData<ReviewSchedule>(scope, "review-slots", {});
  const [log] = useStudyData<Result[]>(scope, "practice-log", []);
  const [notes] = useStudyData<Notes>(scope, "mistake-notes", {});
  const events = usePracticeLog(scope, log);
  const reviews: ReviewSchedule = basic ? {} : savedReviews;
  const suggestions = !basic && plan
    ? weeklyReview(
        plan,
        today,
        skills,
        events,
        notes,
        reviews,
      )
    : {};
  const dialog = useRef<HTMLDialogElement>(null);
  const [addDay, setAddDay] = useState(today);
  const first = view === "Week" ? plusDays(selected, -((date(selected).getDay() + 6) % 7)) : selected;
  // The selected week can stay visible while the student browses other months.
  const generated = new Map<string, Task[]>();
  // The review preview follows today, including when the calendar shows a different week.
  const reviewDays: ReviewDay[] = [];
  const horizon = plusDays(today, 7);
  if (plan) {
    // Completing a review can free a different task on the same day. Avoid
    // suggesting the identical drill for that slot immediately afterwards.
    const completedReviews = new Set(
      plan.done
        .filter((id) => id.slice(0, 10) >= today && id.slice(0, 10) < horizon && reviews[id])
        .map((id) => reviews[id].href),
    );
    const firstOfMonth = monthStart(month);
    const weeks = new Set<number>();
    for (const [start, length] of [
      [first, 7],
      [today, 7],
      [plusDays(firstOfMonth, -date(firstOfMonth).getDay()), 42],
    ] as const) {
      const offset = distance(plan.start, start);
      for (let i = 0; i < length; i++) weeks.add(Math.floor((offset + i) / 7));
    }
    for (const week of weeks) {
      if (week < 0 || week * 7 >= distance(plan.start, plan.settings.date)) continue;
      for (const day of schedule(plan.settings, plan.start, week)) {
        generated.set(
          day.key,
          day.tasks.map((task) => {
            const id = taskId(day.key, task);
            const done = plan.done.includes(id);
            const current = reviews[id];
            const candidate = suggestions[id];
            const suggested = candidate && !completedReviews.has(candidate.href) ? candidate : undefined;
            if (!done && day.key >= today && day.key < horizon && (current || suggested)) {
              reviewDays.push({ day: day.key, id, original: task, current, suggested });
            }
            return { ...task, ...current, id, done };
          }),
        );
      }
    }
  }
  reviewDays.sort((a, b) => a.day.localeCompare(b.day));
  function adapt(reset: boolean) {
    if (blockFeature("planner")) return;
    updateReviews((old) => {
      const next = { ...old };
      for (const { id, suggested } of reviewDays) {
        if (!reset && suggested) next[id] = suggested;
        else delete next[id];
      }
      return next;
    });
    go(today);
    show("Focus");
  }
  function tasks(key: string): Task[] {
    return [...(generated.get(key) ?? []), ...extra.filter((t) => t.key === key)];
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = plusDays(first, i);
    return { key, items: tasks(key) };
  });
  const weekly = days.flatMap((day) => day.items);
  const done = weekly.filter((t) => t.done).length;
  const test = plan?.settings.date;
  function go(key: string) {
    setDay(key === today ? "" : key);
    setMonth("");
  }
  function add(key: string) {
    setAddDay(key);
    dialog.current?.showModal();
  }
  const calendar = (
    <Calendar
      month={month}
      onMove={setMonth}
      today={today}
      chosen={selected}
      tasks={tasks}
      test={test}
      large={view === "Month"}
      onChoose={(key) => {
        go(key);
        show("Focus");
      }}
    />
  );
  return (
    <>
      <WorkspaceBanner
        scene="planner"
        backdrop={<Landscape />}
        title="Study planner"
        description={
          test
            ? test > today
              ? distance(today, test) + " days until your SAT on " + label(test)
              : "Choose a new test date to keep studying"
            : "Build a schedule around your SAT date and score goal"
        }
      >
        <button onClick={edit}>
          {plan ? <PenLine size={16} /> : <Plus size={17} />}
          {plan ? "Edit plan" : "Create study plan"}
        </button>
        <Link prefetch={false} href="/tutor" aria-label="Ask SolvePlot Tutor">
          <MessagesSquare size={16} /> Ask Tutor
        </Link>
      </WorkspaceBanner>
      <div className={s.page + " " + s.collection + " " + p.planner}>
        <div className={p.tools}>
          <div
            className={s.switcher + " " + p.views}
            role="group"
            data-slide-track=""
            aria-label="Calendar view"
          >
            {views.map(({ name, icon: Icon }) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => {
                  if (view === "Month" && name !== "Month" && monthStart(selected) !== monthStart(month))
                    go(month);
                  show(name);
                }}
              >
                <Icon size={16} />
                {name}
              </button>
            ))}
          </div>
          <button
            className={s.pill}
            aria-label="Add task"
            onClick={() =>
              add(
                view === "Month" && monthStart(month) !== monthStart(selected) ? monthStart(month) : selected,
              )
            }
          >
            <Plus size={17} />
            Add task
          </button>
        </div>
        {plan && test && test > today && <AdaptiveReview key={String(basic)} days={reviewDays} adapt={adapt} />}
        <div className={p.inside}>
          {view === "Month" ? (
            <div className={p.fullMonth}>{calendar}</div>
          ) : (
            <div className={p.layoutAgenda}>
              <section>
                <div className={p.range}>
                  <h2>
                    {label(first, { month: "short", day: "numeric" })} to{" "}
                    {label(days[6].key, { month: "short", day: "numeric" })}
                  </h2>
                  <div className={p.actions}>
                    <button onClick={() => go(today)}>Today</button>
                    <button aria-label="Previous week" onClick={() => go(plusDays(selected, -7))}>
                      <ChevronLeft size={17} />
                    </button>
                    <button aria-label="Next week" onClick={() => go(plusDays(selected, 7))}>
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
                {days.map(({ key, items }) => (
                  <div key={key} className={p.day} data-today={key === today} data-view={view}>
                    <header>
                      <h3>
                        {key === today ? "Today" : label(key, { weekday: "long" })}
                        <span>{label(key, { month: "short", day: "numeric" })}</span>
                      </h3>
                      <button aria-label={"Add task on " + label(key)} onClick={() => add(key)}>
                        <Plus size={17} />
                      </button>
                    </header>
                    <div>
                      {key === test && <strong className={p.exam}>SAT test day</strong>}
                      {key !== test && !items.length && (
                        <button className={p.free} onClick={() => add(key)}>
                          Nothing planned
                        </button>
                      )}
                      {items.map((task) => (
                        <div className={p.task} data-done={task.done} key={task.id}>
                          <button
                            aria-label={"Complete " + task.name}
                            aria-pressed={task.done}
                            onClick={() =>
                              task.href
                                ? toggle(task.id)
                                : save((all) =>
                                    all.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                                  )
                            }
                          >
                            {task.done && <Check size={15} />}
                          </button>
                          <div>
                            <strong>{task.name}</strong>
                            <span className={s.row}>
                              <span data-subject={task.subject}>{task.subject}</span>
                              <Clock3 size={13} />
                              {task.time} min
                            </span>
                          </div>
                          {task.href ? (
                            <Link prefetch={false} href={task.href} className={s.mutedLink}>
                              {task.done ? "Review" : "Start"}
                              <ArrowUpRight size={15} />
                            </Link>
                          ) : (
                            <button
                              className={p.delete}
                              aria-label={"Remove " + task.name}
                              onClick={() => save((all) => all.filter((t) => t.id !== task.id))}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
              <aside className={p.side}>
                <section className={p.plan}>
                  <h2>My study plan</h2>
                  {plan ? (
                    <>
                      <div className={p.goal}>
                        <i />
                        SAT · {label(plan.settings.date)}
                      </div>
                      <p>
                        {plan.settings.english + plan.settings.math} current score · {plan.settings.goal}{" "}
                        target
                      </p>
                    </>
                  ) : (
                    <button onClick={edit}>
                      <Plus size={15} />
                      Set your test date
                    </button>
                  )}
                  {!!weekly.length && (
                    <>
                      <div className={p.progress}>
                        <span style={{ width: (100 * done) / weekly.length + "%" }} />
                      </div>
                      <p role="status">
                        {done} of {weekly.length} tasks complete
                      </p>
                    </>
                  )}
                </section>
                {calendar}
                <div className={p.legend}>
                  {["Math", "English", "Review", "Test"].map((sub) => (
                    <span key={sub}>
                      <i data-subject={sub} />
                      {sub}
                    </span>
                  ))}
                </div>
              </aside>
            </div>
          )}
        </div>
        <dialog ref={dialog} className={p.addDialog} aria-labelledby="add-heading">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const name = String(data.get("name")).trim();
              if (!name) return;
              const key = String(data.get("day"));
              save((all) => [
                ...all,
                {
                  id: crypto.randomUUID(),
                  key,
                  name,
                  time: Number(data.get("minutes")),
                  done: false,
                  subject: "Review",
                },
              ]);
              go(key);
              show("Focus");
              dialog.current?.close();
              event.currentTarget.reset();
            }}
          >
            <div className={s.spread}>
              <h2 id="add-heading">Add a study task</h2>
              <button
                type="button"
                className={s.pill}
                onClick={() => dialog.current?.close()}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <label>
              Task
              <input
                className={s.field}
                name="name"
                required
                maxLength={90}
                pattern=".*\S.*"
                placeholder="Review practice test mistakes"
              />
            </label>
            <label>
              Study date
              <input
                className={s.field}
                name="day"
                type="date"
                required
                value={addDay}
                onChange={(e) => setAddDay(e.target.value)}
              />
            </label>
            <label>
              Minutes
              <input
                className={s.field}
                type="number"
                name="minutes"
                min={1}
                max={240}
                required
                defaultValue={20}
              />
            </label>
            <button className={s.action}>Save task</button>
          </form>
        </dialog>
      </div>
    </>
  );
}
