import { satDates } from "../study-plan";
import { easternDate, selection } from "./checkout";

export type Offer = {
  plan: "plus" | "monthly" | "sat";
  name: string;
  cents: number;
  comparison?: { cents: number; percent: number };
  date?: string;
  expires?: number;
};

export const passBands = [
  { through: 7, cents: 129 },
  { through: 14, cents: 179 },
  { through: 30, cents: 199 },
  { through: 45, cents: 499 },
  { through: 59, cents: 549 },
  { through: 75, cents: 749 },
  { through: null, cents: 999 },
];

const day = 86400000;

// The first UTC second whose Eastern calendar date is after the exam.
// Both possible US offsets are checked so the spring DST weekend works too.
export function endOfExam(date: string) {
  const next = Date.parse(date) + day;
  const early = next + 4 * 3600000;
  return (easternDate.format(early) > date ? early : early + 3600000) / 1000;
}

export function offers(now = new Date()): Offer[] {
  const today = easternDate.format(now);
  const passes = satDates
    .filter((date) => date > today)
    .map((date) => {
      const days = (Date.parse(date) - Date.parse(today)) / day;
      const { cents } = passBands.find((band) => band.through === null || days <= band.through)!;
      return { plan: "sat" as const, date, name: "SAT pass", cents, expires: endOfExam(date) };
    });
  return [
    { plan: "plus", name: "Plus", cents: 199, comparison: { cents: 306, percent: 35 } },
    { plan: "monthly", name: "Pro", cents: 499, comparison: { cents: 998, percent: 50 } },
    ...passes,
  ];
}

export function resolveOffer(input: unknown, now = new Date()) {
  const parsed = selection.safeParse(input);
  if (!parsed.success) return;
  const choice = parsed.data;
  return offers(now).find((o) => o.plan === choice.plan && (choice.plan !== "sat" || o.date === choice.date));
}
