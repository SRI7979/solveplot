"use client";
import { shuffled } from "@/lib/shuffled";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownWideNarrow,
  BookOpen,
  Calculator,
  Bookmark,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Funnel,
  Layers,
  List,
  ListChecks,
  LockKeyhole,
  Minus,
  Search,
  Shuffle,
  X,
} from "lucide-react";
import StudyMenu from "@/components/cloud/StudyMenu";
import {
  BANK_DIFFICULTIES,
  bankSelectionState,
  defaultBankFilters,
  toggleBankDifficulty,
  toggleBankSkills,
  type BankFilters,
} from "@/lib/question-bank-filters";
import type { BankQuestionSummary } from "@/lib/question-bank-types";
import s from "@/components/study/study.module.css";
import t from "./topic-browser.module.css";

type Row = BankQuestionSummary & { status?: "correct" | "incorrect"; review?: boolean; locked?: boolean };
type Skill = { id: string; title: string; domain: string };
const completions = ["All questions", "Unanswered", "Previously answered", "Previously incorrect", "Bookmarked"];
const orders = ["Random", "Topic order", "Easiest first", "Hardest first"];
const allLevels = "All levels";

export function useBrowserSettings(initial: BankFilters) {
  const [filters, setFilters] = useState(initial);
  const [order, setOrder] = useState(orders[0]);
  const [list, setList] = useState(false);
  const [expanded, expand] = useState(false);
  return { filters, setFilters, order, setOrder, list, setList, expanded, expand };
}

function SelectTopic({
  checked,
  label,
  select,
}: {
  checked: boolean | "mixed";
  label: string;
  select: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-label={label}
      aria-checked={checked}
      onClick={select}
      className={t.select}
    >
      <span>
        {checked === "mixed" ? <Minus size={14} /> : checked ? <Check size={14} strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

export default function TopicBrowser({
  settings,
  subject,
  skills,
  rows,
  onPractice,
  warm,
}: {
  settings: ReturnType<typeof useBrowserSettings>;
  subject: "Math" | "Reading & Writing";
  skills: Skill[];
  rows: Row[];
  onPractice: (ids: string[], index: number) => void;
  warm?: () => void;
}) {
  const { filters, setFilters, order, setOrder, list, setList, expanded, expand } = settings;
  const { selectedSkills: selected, difficulties, completion, search } = filters;
  const update = (change: Partial<BankFilters>) => setFilters((current) => ({ ...current, ...change }));
  function reset() {
    setFilters(defaultBankFilters());
    setOrder(orders[0]);
  }
  const filtered = !!(selected.length || difficulties.length || search || completion !== completions[0]);
  const groups = skills
    .map((skill) => ({ ...skill, items: rows.filter((q) => q.skillId === skill.id) }))
    .filter((g) => g.items.length);
  const domains = [...new Set(groups.map((g) => g.domain))];
  const ordered = groups.flatMap((g) => g.items);
  if (order === orders[2] || order === orders[3]) {
    const sign = order === orders[2] ? 1 : -1;
    ordered.sort(
      (a, b) => sign * (BANK_DIFFICULTIES.indexOf(a.difficulty) - BANK_DIFFICULTIES.indexOf(b.difficulty)),
    );
  }
  const chosen = selected.length ? ordered.filter((q) => selected.includes(q.skillId)) : ordered;
  const count = new Set(chosen.map((q) => q.skillId)).size;
  function start(items: Row[], first?: string) {
    const sequence = !first && order === "Random" ? shuffled(items) : items;
    const ids = sequence.map((q) => q.id);
    if (!first && items.some((q) => q.locked)) {
      const preview = items.find((q) => !q.locked);
      if (preview) ids.unshift(...ids.splice(ids.indexOf(preview.id), 1));
    }
    if (ids.length) onPractice(ids, first ? ids.indexOf(first) : 0);
  }
  const intent = { onPointerEnter: warm, onFocus: warm };
  const caption = difficulties.length ? difficulties.join(" + ") : "Difficulty";
  const selection = (ids: string[]) => update({ selectedSkills: toggleBankSkills(selected, ids) });

  return (
    <div className={s.page + " " + t.browser} data-subject={subject}>
      <Link prefetch={false} href="/question-bank" className={s.mutedLink}>
        <ChevronLeft size={16} />
        Back to Question Bank
      </Link>
      <header className={t.title}>
        <h1>
          {subject === "Math" ? <Calculator aria-hidden /> : <BookOpen aria-hidden />}
          {subject}
        </h1>
        <button className={s.button} onClick={() => setList(!list)}>
          {list ? <Layers size={16} /> : <List size={17} />}
          {list ? "View topics" : "View questions"}
        </button>
      </header>
      <div className={t.toolbar}>
        <StudyMenu
          label="Difficulty"
          displayLabel={caption}
          value={difficulties.join(", ") || allLevels}
          selectedValues={difficulties.length ? difficulties : [allLevels]}
          icon={<ChartNoAxesColumn size={17} />}
          options={[allLevels, ...BANK_DIFFICULTIES].map((value) => ({ value, icon: ChartNoAxesColumn }))}
          onSelect={(value) =>
            update({
              difficulties:
                value === allLevels ? [] : toggleBankDifficulty(difficulties, value as Row["difficulty"]),
            })
          }
        />
        <StudyMenu
          label="Completed"
          displayLabel={completion === "All questions" ? "Completed" : completion.replace("Previously ", "")}
          value={completion}
          icon={<Check size={17} />}
          options={completions.map((value) => ({ value, icon: value === "Bookmarked" ? Bookmark : ListChecks }))}
          onSelect={(completion) => update({ completion })}
        />
        <StudyMenu
          label="Practice order"
          displayLabel={"Order: " + order}
          value={order}
          icon={order === "Random" ? <Shuffle size={16} /> : <ArrowDownWideNarrow size={16} />}
          options={orders.map((value) => ({ value, icon: value === "Random" ? Shuffle : ArrowDownWideNarrow }))}
          onSelect={setOrder}
        />
        <button className={s.button} aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <Funnel size={16} />
          Filters
          <ChevronDown size={16} />
        </button>
        {filtered && (
          <button className={t.clear} onClick={reset}>
            Clear filters <X size={14} />
          </button>
        )}
      </div>
      {(expanded || search) && (
        <div className={t.search}>
          <Search size={17} />
          <input
            className={s.field}
            aria-label="Search questions or skills"
            type="search"
            placeholder="Search questions or skills"
            value={search}
            onChange={(e) => update({ search: e.target.value })}
          />
          {expanded && (
            <StudyMenu
              label="Select a topic"
              displayLabel="Topics"
              icon={<Layers size={16} />}
              value={selected.join(", ") || "All topics"}
              selectedValues={selected.length ? selected : ["All topics"]}
              options={[
                { value: "All topics", icon: Layers },
                ...skills.map((skill) => ({ value: skill.id, label: skill.title, icon: ListChecks })),
              ]}
              onSelect={(id) => (id === "All topics" ? update({ selectedSkills: [] }) : selection([id]))}
            />
          )}
        </div>
      )}
      <section className={t.launch}>
        <div>
          <h2>{selected.length ? "Practice selected topics" : "Practice all topics"}</h2>
          <p role="status">
            {chosen.length
              ? chosen.length +
                " question" +
                (chosen.length === 1 ? "" : "s") +
                " across " +
                count +
                " skill" +
                (count === 1 ? "" : "s") +
                " in " +
                subject
              : "No matching questions"}
          </p>
        </div>
        <button className={s.action} {...intent} disabled={!chosen.length} onClick={() => start(chosen)}>
          Start practice <ChevronRight size={16} />
        </button>
      </section>
      {list ? (
        <section aria-label="Matching questions">
          {chosen.map((q) => (
            <button
              type="button"
              key={q.id}
              className={t.question}
              {...(q.locked ? {} : intent)}
              onClick={() => start(chosen, q.id)}
            >
              <span>
                {q.title}
                <small>{skills.find((skill) => skill.id === q.skillId)?.title}</small>
              </span>
              {q.review && <Bookmark size={15} aria-label="Bookmarked" />}
              <small>{q.difficulty}</small>
              {q.locked ? (
                <LockKeyhole size={16} aria-label="Sign in to practice" />
              ) : q.status === "correct" ? (
                <CircleCheck color="var(--success)" size={17} aria-label="Correct" />
              ) : q.status === "incorrect" ? (
                <CircleX size={17} color="var(--danger)" aria-label="Try again" />
              ) : (
                <ChevronRight size={17} />
              )}
            </button>
          ))}
        </section>
      ) : (
        !!groups.length && (
          <section aria-label="Topics">
            <div className={t.columns + " " + t.labels}>
              <span>Topic</span>
              <span>Progress</span>
              <span>Accuracy</span>
            </div>
            {domains.map((domain) => {
              const group = groups.filter((g) => g.domain === domain);
              const ids = group.map((g) => g.id);
              return (
                <section key={domain} className={t.group}>
                  <div className={t.domain}>
                    <h2>{domain}</h2>
                    <button onClick={() => selection(ids)}>
                      {bankSelectionState(selected, ids) === true ? "Deselect all" : "Select all"}
                    </button>
                  </div>
                  {group.map(({ id, title, items }) => {
                    const answered = items.filter((q) => q.status).length;
                    const correct = items.filter((q) => q.status === "correct").length;
                    return (
                      <div className={t.columns + " " + t.topic} key={id} data-selected={selected.includes(id)}>
                        <div>
                          <SelectTopic
                            label={title}
                            checked={selected.includes(id)}
                            select={() => selection([id])}
                          />
                          <button
                            className={t.name}
                            {...intent}
                            onClick={() => start(ordered.filter((q) => q.skillId === id))}
                            title={"Practice " + title}
                          >
                            {title}
                          </button>
                        </div>
                        <div className={t.progress}>
                          <span>
                            <i style={{ width: (100 * answered) / items.length + "%" }} />
                          </span>
                          {answered}/{items.length}
                        </div>
                        <span>{answered ? Math.round((correct / answered) * 100) + "%" : "–"}</span>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </section>
        )
      )}
      {!chosen.length && (
        <button className={s.button} onClick={reset}>
          Show all questions
        </button>
      )}
      {subject === "Math" && (
        <Link prefetch={false} className={s.mutedLink + " " + t.analytics} href="/question-bank/analytics">
          View Math analytics <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
