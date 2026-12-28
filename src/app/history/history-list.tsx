"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronDown,
  CircleAlert,
  Lightbulb,
  ListChecks,
  Search,
  SlidersHorizontal,
  SquareFunction,
  Zap,
} from "lucide-react";
import type { ProblemSummary } from "@/lib/problem-history";
import { METHOD_LABELS } from "@/lib/method-labels";
import MathText from "@/components/math-text";
import { GraphTile } from "@/components/cloud/Plots";
import StudyMenu from "@/components/cloud/StudyMenu";
import styles from "./history.module.css";

type Example = Pick<ProblemSummary, "id" | "question" | "answer" | "method" | "trick"> & {
  steps: string[];
  plainText?: boolean;
};

const examples: Example[] = [
  {
    id: "quadratic",
    method: "desmos",
    trick: "Quadratic equations",
    question: "If x^2 − 8x + 12 = 5, what is the greater value of x?",
    answer: "7",
    steps: [
      "Enter y = x^2 − 8x + 12 and y = 5 on separate lines in Desmos",
      "Select the points where the graphs meet. The coordinates are (1, 5) and (7, 5)",
      "The point on the right has the larger x value, so the answer is 7",
    ],
  },
  {
    id: "systems",
    method: "algebra",
    trick: "Systems of linear equations",
    question: "If x + y = 12 and 2x − y = 3, what is the value of x?",
    answer: "5",
    steps: [
      "Add the two equations to cancel the y terms",
      "The remaining terms give 3x = 15",
      "Divide both sides by 3 to get x = 5",
    ],
  },
  {
    id: "tickets",
    plainText: true,
    method: "mental_math",
    trick: "Ticket prices",
    question:
      "A theater sold 16 tickets for $41. Adults paid $3 and students paid $2. How many adults bought tickets?",
    answer: "9",
    steps: [
      "If everyone paid the student price, 16 tickets would cost $32",
      "The theater collected $9 more than that",
      "Each adult ticket adds $1, so 9 adults bought tickets",
    ],
  },
  {
    id: "substitution",
    method: "shortcut",
    trick: "Substitution",
    question: "If 2x + y = 20, what is the value of 2(2x + y)^2 + 9(2x + y)?",
    answer: "980",
    steps: [
      "The same expression, 2x + y, appears twice",
      "Replace it with 20 in both places to get 2(20)^2 + 9(20)",
      "Add 800 and 180 to get 980",
    ],
  },
];

const icons = {
  desmos: GraphTile,
  algebra: SquareFunction,
  mental_math: Calculator,
  plug_in_answers: ListChecks,
  shortcut: Lightbulb,
};
const savedDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function QuestionRow({ entry }: { entry: Example | ProblemSummary }) {
  const [expanded, setExpanded] = useState(false);
  const solved = !("status" in entry) || entry.status === "solved";
  const Icon = solved ? (icons[entry.method] ?? Zap) : CircleAlert;
  const title = solved ? entry.trick || METHOD_LABELS[entry.method] : "Check your upload";
  const question = entry.question || "This upload needs another look";
  const label = [title, question, solved ? `Answer ${entry.answer}` : "Needs attention"].join(". ");
  const date = "created_at" in entry ? savedDate.format(new Date(entry.created_at)) : null;
  const summary = (
    <>
      <span className={styles.icon} data-method={solved ? entry.method : "check"} aria-hidden="true">
        <Icon />
      </span>
      <span className={styles.problem}>
        <span className={styles.title}>{title}</span>
        <span className={styles.excerpt}>
          {"steps" in entry && entry.plainText ? question : <MathText>{question}</MathText>}
        </span>
      </span>
      <span className={styles.meta}>
        {solved ? (
          <span className={styles.answer}>
            <Check size={15} strokeWidth={2.5} aria-hidden="true" /> Answer
            <strong>
              <MathText>{entry.answer}</MathText>
            </strong>
          </span>
        ) : (
          <span>Needs attention</span>
        )}
        {"created_at" in entry && <time dateTime={entry.created_at}>{date}</time>}
      </span>
    </>
  );

  if (!("steps" in entry)) {
    return (
      <Link prefetch={false} href={`/history/${entry.id}`} aria-label={`${label}. ${date}`} className={styles.row}>
        {summary}
        <ArrowUpRight className={styles.arrow} size={18} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <>
      <button
        className={styles.row}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={entry.id}
        onClick={() => setExpanded(!expanded)}
      >
        {summary}
        <ChevronDown className={styles.arrow} size={18} aria-hidden="true" />
      </button>
      <div id={entry.id} className={styles.steps} hidden={!expanded}>
        <h3>{METHOD_LABELS[entry.method]}</h3>
        <ol>
          {entry.steps.map((step) => (
            <li key={step}>
              {entry.plainText ? step : <MathText>{step}</MathText>}
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

export default function HistoryList({ problems }: { problems?: ProblemSummary[] }) {
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("");
  const entries: (Example | ProblemSummary)[] = problems ?? examples;
  const methods = [...new Set(entries.map((entry) => entry.method))];
  const search = query.trim().toLowerCase().replaceAll("−", "-");
  const matching = entries.filter(
    (entry) =>
      (!method || method === entry.method) &&
      [entry.question, entry.trick, entry.answer, METHOD_LABELS[entry.method]].some((text) =>
        text?.toLowerCase().replaceAll("−", "-").includes(search),
      ),
  );

  return (
    <>
      <div className={styles.toolbar}>
        <h2>
          {problems ? "Saved questions" : "Example solutions"} <span role="status">{matching.length}</span>
        </h2>
        <label className={styles.search} data-textbox>
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label={problems ? "Search this page of history" : "Search examples"}
            placeholder={problems ? "Search this page" : "Search"}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <StudyMenu label="Filter by method" icon={<SlidersHorizontal size={16} />}
          displayLabel={method ? METHOD_LABELS[method as ProblemSummary["method"]] : "All methods"}
          value={method} onSelect={setMethod}
          options={[{ value: "", label: "All methods", icon: ListChecks }, ...methods.map(value => ({
            value, label: METHOD_LABELS[value], icon: value === "desmos" ? Calculator : SquareFunction
          }))]} />
      </div>
      {matching.length ? (
        <ul className={styles.list}>
          {matching.map((entry) => (
            <li key={entry.id}>
              <QuestionRow entry={entry} />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <h2>No matching questions</h2>
          <button
            onClick={() => {
              setQuery("");
              setMethod("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
