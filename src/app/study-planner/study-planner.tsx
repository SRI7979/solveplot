"use client";
import { useState } from "react";
import Agenda from "./agenda";
import { ArrowRight, CalendarDays, PenLine } from "lucide-react";
import {
  distance,
  plusDays,
  satDates,
  schedule,
  score,
  splitTotal,
  type PlanSettings,
} from "@/lib/study-plan";
import { useStudyData, useStudyDay } from "@/components/study/use-study-data";
import StudyMenu from "@/components/cloud/StudyMenu";
import s from "@/components/study/study.module.css";
import p from "./planner.module.css";

const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dateLabel = (key: string, short = false) =>
  new Date(key + "T12:00:00").toLocaleDateString(
    "en-US",
    short ? { month: "short", day: "numeric" } : { month: "long", day: "numeric", year: "numeric" },
  );

function ScoreField({
  label,
  value,
  total = false,
  change,
}: {
  label: string;
  value: number;
  total?: boolean;
  change: (n: number) => void;
}) {
  const [draft, set] = useState<string | null>(null);
  const min = total ? 400 : 200,
    max = total ? 1600 : 800;
  function commit(n: number) {
    set(null);
    change(score(n, min, max));
  }
  return (
    <label className={p.score}>
      {label}
      <input
        className={s.field}
        type="text"
        inputMode="numeric"
        aria-label={label + " score"}
        maxLength={total ? 4 : 3}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
        onBlur={() => (draft ? commit(Number(draft)) : set(null))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
          if (e.key === "Escape") set(null);
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            commit(Number(draft || value) + (e.key === "ArrowUp" ? 10 : -10));
          }
        }}
      />
    </label>
  );
}

export type Plan = { settings: PlanSettings; start: string; done: string[] };
type Sessions = ReturnType<typeof schedule>;
function WeekPreview({ sessions, start }: { sessions: Sessions; start: string }) {
  return (
    <aside className={p.preview} aria-label="Study schedule preview">
      <div className={s.spread}>
        <h2>Your first week</h2>
        <span className={s.muted}>
          {dateLabel(start, true)} to {dateLabel(plusDays(start, 6), true)}
        </span>
      </div>
      <ol className={p.week}>
        {Array.from({ length: 7 }, (_, i) => {
          const key = plusDays(start, i),
            date = new Date(key + "T12:00:00");
          const day = sessions.find((d) => d.key === key);
          return (
            <li key={key} data-subject={day?.tasks[0].subject}>
              <span>{labels[date.getDay()]}</span>
              <strong>{date.getDate()}</strong>
            </li>
          );
        })}
      </ol>
      {sessions.length === 0 ? (
        <p className={s.muted}>Pick a study day before your test date to see your schedule</p>
      ) : (
        <div>
          {sessions.map((day) => (
            <div className={p.sample} key={day.key}>
              <time dateTime={day.key}>{labels[new Date(day.key + "T12:00:00").getDay()]}</time>
              <div>
                <span data-subject={day.tasks[0].subject}>{day.tasks[0].subject}</span>
                <strong>{day.tasks[0].name}</strong>
              </div>
              <small>{day.tasks.reduce((sum, t) => sum + t.time, 0)} min</small>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
export default function StudyPlanner({
  scope,
  initialDay,
  skills,
}: {
  scope: string;
  initialDay: string;
  skills: import("@/lib/practice-insights").SkillRef[];
}) {
  const today = useStudyDay(initialDay);
  const dates = satDates.filter((date) => date > today);
  const [saved, save] = useStudyData<Plan | null>(scope, "plan", null);
  const [draft, set] = useState<PlanSettings | null>(null);

  const settings = draft ??
    saved?.settings ?? {
      date: dates[0] ?? "",
      math: 600,
      english: 600,
      goal: 1400,
      days: [1, 3, 5, 6],
      minutes: 30,
    };
  const { date, math, english, goal, days, minutes } = settings;
  const total = math + english;
  const remaining = distance(today, date);
  const validTime = minutes >= 5 && minutes <= 180 && Number.isInteger(minutes);
  const sessions = remaining <= 3650 && validTime ? schedule(settings, today, 0) : [];
  const valid = remaining > 0 && remaining <= 3650 && goal >= total && sessions.length > 0;
  const edit = (patch: Partial<PlanSettings>) => set({ ...settings, ...patch });
  const custom = !dates.includes(date);
  if (!draft)
    return (
      <Agenda
        skills={skills}
        today={today}
        scope={scope}
        plan={saved}
        edit={() => set(settings)}
        toggle={(id) =>
          save((old) =>
            old
              ? {
                  ...old,
                  done: old.done.includes(id) ? old.done.filter((key) => key !== id) : [...old.done, id],
                }
              : null,
          )
        }
      />
    );
  return (
    <div className={s.page}>
      <header className={s.intro}>
        <h1 className={s.heading}>
          <CalendarDays aria-hidden />
          {saved ? "Edit study plan" : "Create study plan"}
        </h1>
        <button type="button" className={s.pill} onClick={() => set(null)}>
          Back to calendar
        </button>
      </header>
      <div className={p.layout}>
        <form
          className={p.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid) return;
            save({ settings, start: today, done: saved?.done ?? [] });

            set(null);
          }}
        >
          <section>
            <div className={s.spread}>
              <h2>Test date</h2>
              <StudyMenu
                label="Test date"
                value={custom ? "custom" : date}
                displayLabel={custom ? "Custom date" : dateLabel(date)}
                icon={<CalendarDays size={17} />}
                options={[
                  ...dates.map((d) => ({ value: d, label: dateLabel(d), icon: CalendarDays })),
                  { value: "custom", label: "Custom date", icon: PenLine },
                ]}
                onSelect={(value) => edit({ date: value === "custom" ? "" : value })}
              />
            </div>
            {custom && (
              <input
                required
                aria-label="Custom test date"
                className={s.field}
                type="date"
                value={date}
                min={plusDays(today, 1)}
                max={plusDays(today, 3650)}
                onChange={(e) => edit({ date: e.target.value })}
              />
            )}
            {remaining <= 0 && <p className={s.muted}>Choose a future test date</p>}
          </section>
          <section>
            <h2>Your scores</h2>
            <div className={p.scores}>
              <ScoreField label="Math" value={math} change={(math) => edit({ math })} />
              <ScoreField label="English" value={english} change={(english) => edit({ english })} />
              <ScoreField
                label="Total"
                value={total}
                total
                change={(n) => edit(splitTotal(n, math, english))}
              />
              <ScoreField label="Target" value={goal} total change={(goal) => edit({ goal })} />
            </div>
            <p className={s.muted} role="status">
              {goal < total
                ? "Choose a target at or above your total"
                : goal === total
                  ? "Practice both sections to maintain your score"
                  : goal - total + " points to your goal"}
            </p>
          </section>
          <section>
            <h2>Weekly routine</h2>
            <div className={p.days} role="group" aria-label="Study days">
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <button
                  type="button"
                  key={day}
                  aria-pressed={days.includes(day)}
                  onClick={() =>
                    edit({ days: days.includes(day) ? days.filter((d) => d !== day) : [...days, day] })
                  }
                >
                  {labels[day]}
                </button>
              ))}
            </div>
            <label className={s.spread}>
              Minutes per day
              <input
                className={s.field}
                type="number"
                required
                min={5}
                max={180}
                value={minutes || ""}
                onChange={(e) => edit({ minutes: Number(e.target.value) })}
              />
            </label>
            {!validTime && <p className={s.muted}>Enter 5 to 180 minutes</p>}
            {!days.length && <p className={s.muted}>Choose at least one day</p>}
          </section>
          <div className={s.row}>
            <button className={s.action} disabled={!valid} type="submit">
              {saved ? "Update plan" : "Build my plan"}
              <ArrowRight size={17} />
            </button>
            <button type="button" className={s.pill} onClick={() => set(null)}>
              Cancel
            </button>
            {scope === "guest" && <span className={s.muted}>Saved in this browser</span>}
          </div>
        </form>
        <WeekPreview sessions={sessions} start={today} />
      </div>
    </div>
  );
}
