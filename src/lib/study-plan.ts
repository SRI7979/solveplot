import { BANK_SKILLS } from "./question-bank-skills";
import { englishQuestions } from "../content/english";

// Confirmed weekend dates from https://satsuite.collegeboard.org/sat/dates-deadlines
export const satDates = ["2027-03-06", "2027-05-01", "2027-06-05"];
export type PlanSettings = {
  date: string;
  math: number;
  english: number;
  goal: number;
  days: number[];
  minutes: number;
};
export function dateKey(day: Date) {
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");
}
export function plusDays(key: string, n: number) {
  const day = new Date(key + "T12:00:00");
  day.setDate(day.getDate() + n);
  return dateKey(day);
}
export function distance(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}
export function score(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value / 10) * 10));
}
// Adjust both section scores together, preserving the student's score gap within one increment.
export function splitTotal(total: number, math: number, english: number) {
  const next = score(total, 400, 1600);
  const m = score((next + math - english) / 2, Math.max(200, next - 800), Math.min(800, next - 200));
  return { math: m, english: next - m };
}
export function schedule(settings: PlanSettings, start: string, week: number) {
  const { date, days, minutes, math, english, goal } = settings;
  const first = plusDays(start, week * 7);
  const target = goal / 2;
  const needM = Math.max(0, target - math),
    needE = Math.max(0, target - english);
  const share = (needM + 60) / (needE + needM + 120);
  let dayIndex = week * days.length;
  const sessions = [];
  for (let offset = 0; offset < 7; offset++) {
    const key = plusDays(first, offset);
    if (key >= date || !days.includes(new Date(key + "T12:00:00").getDay())) continue;
    const i = dayIndex++;
    const before = Math.round(i * share);
    const focusMath = Math.round((i + 1) * share) > before;
    const skill = BANK_SKILLS[before % BANK_SKILLS.length];
    const reading = englishQuestions[((i - before) * 5) % englishQuestions.length];
    const review = distance(key, date) <= 3;
    const vocabTime = !focusMath && minutes >= 20 ? Math.min(10, Math.floor(minutes / 4)) : 0;
    const reviewTime = minutes >= 30 ? Math.min(15, Math.round(minutes / 5)) : 0;
    const primary = focusMath
      ? { name: skill.title, href: "/question-bank?skill=" + skill.id, subject: "Math" }
      : { name: reading.skill, href: "/question-bank?subject=english&english=" + reading.id, subject: "English" };
    const tasks = [
      { ...primary, name: (review ? "Review · " : "") + primary.name, time: minutes - vocabTime - reviewTime },
    ];
    if (vocabTime) tasks.push({ name: "Review vocabulary", subject: "English", time: vocabTime, href: "/vocab" });
    if (reviewTime)
      tasks.push({
        name: "Go over missed questions",
        subject: "Review",
        time: reviewTime,
        href: focusMath ? "/question-bank/analytics" : "/question-bank?subject=english&status=incorrect",
      });
    sessions.push({ key, tasks });
  }
  return sessions;
}
