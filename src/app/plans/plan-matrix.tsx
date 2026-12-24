import { useState } from "react";
import { Art } from "./art";
import { Check, Minus, Sparkles, BookOpen, Target, CalendarDays } from "lucide-react";
import { caps, names, type Tier } from "@/lib/billing/simulation";
import { locked, tools, type Feature } from "@/lib/billing/preview-gates";
import s from "./matrix.module.css";

const tiers: Tier[] = ["free", "plus", "monthly", "sat"];
const groups = [
  [Sparkles, "Daily AI", []],
  [BookOpen, "Learning", ["lessons", "finals", "sheets", "vocabulary", "spaced", "cards"]],
  [Target, "Practice", ["tests", "rush", "sets", "challenge", "adaptive", "remix"]],
  [CalendarDays, "Review", ["planner", "analysis", "mistakes", "retries"]],
] as const;
// Extra rows describe capabilities of existing tools and share their access rule.
const details: Record<(typeof groups)[number][1], readonly (readonly [string, Feature?])[]> = {
  "Daily AI": [
    ["Desmos walkthroughs"],
    ["Follow-up questions"],
    ["Tutor inside practice"],
    ["Advanced Tutor model", "advanced"],
    ["Explain a mistake from your notebook", "mistakes"],
  ],
  Learning: [
    ["Vocabulary quizzes and matching"],
    ["Example sentences"],
    ["Lesson checkpoints", "lessons"],
    ["Full Desmos course", "lessons"],
    ["Download the full PDF collection", "sheets"],
    ["Review words due today", "spaced"],
  ],
  Practice: [
    ["Math and English question banks"],
    ["Mark questions for review"],
    ["Answer elimination"],
    ["Rush streaks and timed runs", "rush"],
    ["Practice by last result", "sets"],
    ["Choose set size and time limit", "sets"],
    ["Second module matched to performance", "adaptive"],
    ["Review missed questions after a timed run", "rush"],
  ],
  Review: [
    ["Study schedule by test date"],
    ["Saved calculator tricks"],
    ["Math question analytics", "analysis"],
    ["Skill breakdown and average pace", "analysis"],
    ["Practice score estimate", "analysis"],
    ["Filter mistakes by difficulty", "mistakes"],
    ["Mark mistakes as mastered", "mistakes"],
    ["Plan around unfinished work", "planner"],
    ["Daily practice chart", "analysis"],
  ],
};
const partial: Partial<Record<Feature, [string, string, string]>> = {
  lessons: ["Math, Desmos and English", "First lesson each", "All lessons"],
  tests: ["Timed Math tests", "Test 1", "All 4"],
  sheets: ["Printable cheat sheets", "First sheet", "All sheets"],
};
// Only count new checkmarks. Numeric allowances and partial access use text cells.
function extraChecks([, title, features]: (typeof groups)[number]) {
  const rules = [
    ...features.filter((feature) => !partial[feature]),
    ...details[title].map(([, feature]) => feature),
  ];
  return rules.filter(
    (feature) => feature && locked({ plan: "free" }, feature) && !locked({ plan: "plus" }, feature),
  ).length;
}
const ordered = [...groups].sort((a, b) => extraChecks(b) - extraChecks(a));
function row(label: string, value: (tier: Tier) => string | number | boolean) {
  return (
    <tr key={label}>
      <th scope="row">{label}</th>
      {tiers.map((t) => {
        const v = value(t);
        return (
          <td key={t}>
            {v === true ? (
              <Check aria-label="Included" />
            ) : v === false ? (
              <Minus aria-label="Not included" />
            ) : (
              v
            )}
          </td>
        );
      })}
    </tr>
  );
}
export default function PlanMatrix() {
  const [active, setActive] = useState(0);
  const [, title, features] = ordered[active];
  return (
    <div className={s.matrix}>
      <div className={s.tabs} role="group" aria-label="Compare by category">
        {ordered.map(([Icon, name], i) => (
          <button type="button" key={name} aria-pressed={active === i} onClick={() => setActive(i)}>
            <Icon size={17} />
            {name}
          </button>
        ))}
      </div>
      <table aria-label="Compare SolvePlot plans">
        <thead>
          <tr>
            <th scope="col">{title === "Daily AI" ? "Daily allowances" : title + " tools"}</th>
            {tiers.map((t) => (
              <th key={t} scope="col">
                <Art kind={t === "free" ? "lessons" : t} />
                {names[t]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody key={title}>
          {title === "Daily AI" ? (
            <>
              {row("Solver questions", (t) => caps(t).solves)}
              {row("Tutor messages", (t) => caps(t).replies ?? "Unlimited")}
              {row("Advanced replies", (t) => caps(t).advanced || false)}
              {row("No daily standard message cap", (t) => caps(t).replies === null)}
              {row("Photo and text input", () => true)}
              {row("Step-by-step solutions", () => true)}
            </>
          ) : (
            features.map((feature) => {
              const info = partial[feature];
              return row(info?.[0] ?? tools[feature][1], (plan) => {
                const included = !locked({ plan }, feature);
                return info ? info[included ? 2 : 1] : included;
              });
            })
          )}
          {details[title].map(([label, feature]) =>
            row(label, (plan) => !feature || !locked({ plan }, feature)),
          )}
        </tbody>
      </table>
    </div>
  );
}
