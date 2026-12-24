import { z } from "zod";
import { daily } from "./preview";
import type { Offer } from "./offers";

const tier = z.enum(["free", "plus", "monthly", "sat"]);
export type Tier = z.infer<typeof tier>;
export const names = { free: "Free", plus: "Plus", monthly: "Pro", sat: "SAT pass" };
const sample = z.object({
  plan: tier,
  used: z.object({solves:z.number(),replies:z.number(),advanced:z.number()}).optional(),
  slots: z.object({ solves:z.number().optional(), daily:z.number().optional(), advanced:z.number().optional(), rate:z.number().optional() }).optional(),
  unlockId: z.uuid().optional(),
  giftNote: z.string().max(160).optional(),
  gifted: z.boolean().optional(),
  until: z.number(),
  next: z.enum(["free", "plus"]).optional(),
  parent: z.boolean(),
  date: z.string().optional(),
  history: z.array(z.object({ at: z.number(), label: z.string(), cents: z.number() })),
  usage: z.array(z.object({ at: z.number(), kind: z.enum(["solves", "replies", "advanced"]) })),
});
export type Sample = z.infer<typeof sample>;
export type Metric = Sample["usage"][number]["kind"];
export const fresh: Sample = { plan: "free", until: 0, parent: false, history: [], usage: [] };
export const caps = (plan: Tier) => daily[plan === "sat" ? "monthly" : plan];
export function parseSample(raw: string | null) {
  try {
    return sample.parse(JSON.parse(raw ?? "null"));
  } catch {
    return fresh;
  }
}
export function nextMonth(time: number) {
  const d = new Date(time);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + 1, 1);
  const last = new Date(d);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(day, last.getUTCDate()));
  return d.getTime();
}
export function counts(state: Sample, now: number) {
  if (state.slots && state.used) return state.used;
  const totals = { solves: 0, replies: 0, advanced: 0 };
  for (const event of state.usage) {
    if (event.at <= now - 86400000) continue;
    totals[event.kind]++;
    if (event.kind === "advanced") totals.replies++;
  }
  return totals;
}
export function record(state: Sample, kind: Metric, now: number): Sample {
  const used = counts(state, now),
    cap = caps(state.plan);
  if (
    used[kind] >= (cap[kind] ?? Infinity) ||
    (kind === "advanced" && used.replies >= (cap.replies ?? Infinity))
  )
    return state;
  return {
    ...state,
    usage: [...state.usage.filter((x) => x.at > now - 86400000), { kind, at: now }].slice(-2000),
  };
}
export function change(
  state: Sample,
  offer: Offer | undefined,
  now: number,
  parent = false,
  label = "Plan started",
): Sample {
  const plan = offer?.plan ?? "free";
  const row = {
    at: now,
    label: (parent ? "Parent · " : "") + names[plan] + " · " + label,
    cents: offer?.cents ?? 0,
  };
  return {
    ...fresh,
    plan,
    parent,
    date: offer?.date,
    until: offer?.expires ? offer.expires * 1000 : offer ? nextMonth(now) : 0,
    history: [row, ...state.history].slice(0, 25),
  };
}
export function advance(state: Sample, offers: Offer[], now: number): Sample {
  if (state.plan === "free") return state;
  const tier = state.plan === "sat" ? "free" : (state.next ?? state.plan);
  const result = change(
    state,
    offers.find((o) => o.plan === tier),
    now,
    tier !== "free" && state.parent,
    tier === state.plan ? "Renewed" : tier === "free" ? "Access ended" : "Downgraded",
  );
  return { ...result, until: tier === "free" ? 0 : nextMonth(state.until) };
}
