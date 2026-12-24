"use client";
import {blockFeature} from "@/components/preview-actions";
import {usePreview} from "@/components/plan-simulation";
import {locked} from "@/lib/billing/preview-gates";
import { PlanBadge } from "@/components/plan-badge";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Layers,
  ListChecks,
  Puzzle,
  Bookmark,
  SlidersHorizontal,
  Plus,
  ListFilter,
  RotateCcw,
  Search,
} from "lucide-react";
import { vocabulary, intervals, quizOptions, type WordProgress } from "@/content/vocabulary";
import { shuffled } from "@/lib/shuffled";
import { plusDays } from "@/lib/study-plan";
import { useStudyData, useStudyDay } from "@/components/study/use-study-data";

import WorkspaceBanner from "@/components/cloud/WorkspaceBanner";
import CardArt from "@/components/study/card-art";
import StudyMenu from "@/components/cloud/StudyMenu";
import s from "@/components/study/study.module.css";
import v from "./vocab.module.css";

type Mode = "Flashcards" | "Quiz" | "Match" | "Word list";
const all = vocabulary.map((_, i) => i);
const dateLabel = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const filters = [
  { value: "All words", icon: Layers },
  { value: "My set", icon: Bookmark },
  { value: "New", icon: BookOpen },
  { value: "Due today", icon: Clock },
  { value: "In review", icon: CircleCheck },
];

export default function Vocabulary(props: {scope:string; today:string}) {
  const preview = usePreview();
  return <VocabularySession key={preview?.plan ?? "open"} {...props}/>;
}
function VocabularySession({ scope, today: initialDay }: { scope: string; today: string }) {
  const today = useStudyDay(initialDay);
  const [reviews, save] = useStudyData<WordProgress>(scope, "words", {});
  const [tab, setTab] = useState("Explore");
  const [length, setLength] = useStudyData(scope, "vocab-length", 10);
  const [favorites, setFavorites] = useStudyData<string[]>(scope, "vocab-set", []);
  const custom = all.filter((i) => favorites.includes(vocabulary[i][0]));
  const [pairs, setPairs] = useState<number[]>([]);
  const [selected, choose] = useState<number | null>(null);
  const [matched, match] = useState<number[]>([]);
  const [mode, setMode] = useState<Mode>("Word list");
  const [queue, setQueue] = useState<number[]>(all);
  const [pos, setPos] = useState(0);
  const [round, shuffle] = useState(0);
  const [query, search] = useState("");
  const [filter, setFilter] = useState("All words");
  const [shown, flip] = useState(false);
  const [response, pick] = useState("");
  const [right, correct] = useState(0);
  const [missed, retry] = useState<number[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const due = all.filter((i) => reviews[vocabulary[i][0]]?.due <= today);
  const newWords = all.filter((i) => !reviews[vocabulary[i][0]]);
  const future = all
    .filter((i) => reviews[vocabulary[i][0]]?.due > today)
    .sort((a, b) => reviews[vocabulary[a][0]].due.localeCompare(reviews[vocabulary[b][0]].due));
  const basic = locked(usePreview(), "spaced");
  const deck = basic ? all.slice(0, length) : [...due, ...newWords, ...future].slice(0, length);
  const index = queue[pos];
  const [word, kind, meaning, sentence] = vocabulary[index] ?? vocabulary[0];
  const review = reviews[word];
  const status = (term: string) =>
    !reviews[term] ? "New" : reviews[term].due <= today ? "Due today" : "In review";
  const matches = all
    .filter((i) => {
      const [term, , meaning] = vocabulary[i];
      return (
        (filter === "All words" || filter === status(term) || (filter === "My set" && favorites.includes(term))) &&
        [term, meaning].join(" ").toLowerCase().includes(query.toLowerCase().trim())
      );
    })
    .sort((a, b) => vocabulary[a][0].localeCompare(vocabulary[b][0]));
  function begin(next: Mode, ids = all) {
    if (ids === custom && blockFeature("vocabulary")) return;
    if (ids === due && blockFeature("spaced")) return;
    setMode(next);
    setQueue(ids);
    setPos(0);
    flip(false);
    pick("");
    correct(0);
    retry([]);
    shuffle((r) => r + 1);
    top.current?.scrollIntoView({ block: "start" });
  }
  function startQuiz() {
    begin("Quiz", shuffled(all).slice(0, length));
  }
  function startMatch() {
    const words = shuffled(all).slice(0, 5);
    begin("Match", words);
    setPairs(shuffled(words));
    match([]);
    choose(null);
  }
  function pair(id: number) {
    if (selected === null) return;
    if (selected === id) {
      record(!missed.includes(id), id);
      match([...matched, id]);
      choose(null);
      pick("");
    } else {
      pick(vocabulary[id][0]);
      if (!missed.includes(selected)) {
        retry([...missed, selected]);
        record(false, selected);
      }
    }
  }
  function move(n: number) {
    setPos(n);
    flip(false);
    pick("");
  }
  function record(known: boolean, id = index) {
    const word = vocabulary[id][0],
      review = reviews[word];
    if (known && review?.due > today) return;
    const level = known ? Math.min(intervals.length, (review?.level ?? 0) + 1) : 0;
    save((prev) => ({ ...prev, [word]: { level, due: plusDays(today, level ? intervals[level - 1] : 0) } }));
  }
  function grade(selected: string) {
    if (response) return;
    pick(selected);
    record(selected === word);
    if (selected === word) correct((n) => n + 1);
    else retry((old) => [...old, index]);
  }
  const quiz = mode === "Quiz";
  const complete = pos === queue.length;
  return (
    <div ref={top}>
      {mode === "Word list" ? (
        <>
          <WorkspaceBanner
            title="Vocabulary"
            scene="vocab"
            description={`${newWords.length} new words · ${due.length} due today · ${future.length} in review`}
          >
            <button onClick={() => begin("Flashcards", due.length ? due : deck)}>
              {due.length ? "Review due words" : "Study " + deck.length + " words"} <ArrowRight size={16} />
            </button>
            <button onClick={() => setTab(tab === "Library" ? "Explore" : "Library")}>
              {tab === "Library" ? "Explore activities" : "Word library"} <BookOpen size={16} />
            </button>
          </WorkspaceBanner>
          <div className={s.page + " " + s.collection}>
            <div className={s.spread + " " + v.toolbar}>
              <div className={s.switcher + " " + v.tabs} role="group" data-slide-track="" aria-label="Vocabulary view">
                {["Explore", "Library"].map((item) => (
                  <button key={item} aria-pressed={item === tab} onClick={() => setTab(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <div className={s.row}>
                <Link href="/study/cards" className={s.pill}><Layers size={16} /> My flashcards</Link>
                <StudyMenu
                  label="Set size"
                  displayLabel="Options"
                  icon={<SlidersHorizontal size={16} />}
                  value={String(length)}
                  options={[5, 10, 15].map((n) => ({ label: n + " words per set", value: String(n), icon: Layers }))}
                  onSelect={(n) => setLength(Number(n))}
                />
              </div>
            </div>
            {tab === "Explore" ? (
              <>
                <div className={v.modes}>
                  {[
                    {
                      title: "Flashcards",
                      text: basic ? "Study " + length + " words in context." : "Study " + length + " words in context, starting with the ones due for review.",
                      motif: "cards" as const,
                    },
                    {
                      title: "Quick Quiz",
                      text: "Choose the best meaning for each word in a sentence.",
                      motif: "book" as const,
                    },
                    {
                      title: "Match",
                      text: "Pair five words with their definitions in one round.",
                      motif: "match" as const,
                    },
                  ].map(({ title, text, motif }) => (
                    <button
                      key={title}
                      className={v.mode}
                      onClick={
                        title === "Flashcards"
                          ? () => begin("Flashcards", deck)
                          : title === "Match"
                            ? startMatch
                            : startQuiz
                      }
                    >
                      <strong>{title}</strong>
                      <span>{text}</span>
                      <span className={v.start}>
                        Start <ChevronRight size={15} />
                      </span>
                      <CardArt motif={motif} className={v.modeArt} />
                    </button>
                  ))}
                </div>
                <section className={v.create}>
                  <div>
                    <h2>{custom.length ? "My vocabulary set" : "Create your own vocabulary set"}</h2>
                    <p>
                      {custom.length
                        ? custom.length + " saved " + (custom.length === 1 ? "word" : "words")
                        : "Bookmark words in your library to practice them together"}
                    </p>
                  </div>
                  <div className={s.row}>
                    <button
                      className={s.pill}
                      onClick={() => {
                        if (blockFeature("vocabulary")) return;
                        setTab("Library");
                        setFilter("All words");
                        search("");
                      }}
                    >
                      <PlanBadge feature="vocabulary" />{custom.length ? "Edit set" : "Create"}{" "}
                      {custom.length ? <ChevronRight size={16} /> : <Plus size={16} />}
                    </button>
                    {!!custom.length && (
                      <button className={s.action} onClick={() => begin("Flashcards", custom)}>
                        Practice <ChevronRight size={16} />
                      </button>
                    )}
                  </div>
                </section>
              </>
            ) : (
              <section className={v.list}>
                <div className={s.spread}>
                  <h2>
                    Word bank <span className={s.muted}>{matches.length}</span>
                  </h2>
                  <div className={s.row}>
                    <label className={v.search} data-textbox="">
                      <Search size={17} />
                      <input
                        type="search"
                        aria-label="Find a word"
                        placeholder="Search words"
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    <StudyMenu
                      label="Review status"
                      icon={<ListFilter size={16} />}
                      displayLabel={filter}
                      value={filter}
                      onSelect={value => {
                        if (value === "My set" && blockFeature("vocabulary")) return;
                        if ((value === "Due today" || value === "In review") && blockFeature("spaced")) return;
                        setFilter(value);
                      }}
                      options={filters}
                    />
                  </div>
                </div>
                {!matches.length && (
                  <p className={s.muted} role="status">
                    No words match. Try another search or filter.
                  </p>
                )}
                {matches.map((i, j) => {
                  const [term, type, definition] = vocabulary[i];
                  return (
                    <div key={term} className={v.wordRow}>
                      <button
                        className={v.saveWord}
                        aria-label={"Save " + term}
                        aria-pressed={favorites.includes(term)}
                        onClick={() =>
                          !blockFeature("vocabulary") && setFavorites((words) =>
                            words.includes(term) ? words.filter((w) => w !== term) : [...words, term],
                          )
                        }
                      >
                        <Bookmark size={18} fill={favorites.includes(term) ? "currentColor" : "none"} />
                      </button>
                      <button
                        className={v.term}
                        onClick={() => begin("Flashcards", [...matches.slice(j), ...matches.slice(0, j)])}
                      >
                        <span>
                          <strong>{term}</strong> <em>{type}</em>
                        </span>
                        <span>{definition}</span>
                        <span data-due={status(term) === "Due today"}>
                          {status(term) === "In review" ? "Review " + dateLabel(reviews[term].due) : status(term)}
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        </>
      ) : mode === "Match" ? (
        <div className={s.page + " " + v.practice}>
          <div className={s.spread}>
            <button className={s.pill} onClick={() => begin("Word list")}>
              <ArrowLeft size={16} />
              Vocab
            </button>
            <h1><Puzzle size={21} aria-hidden="true" /> Match</h1>
            <span aria-live="polite">
              {matched.length} of {queue.length}
            </span>
          </div>
          <div className={v.track}>
            <span style={{ width: (100 * matched.length) / queue.length + "%" }} />
          </div>
          {matched.length === queue.length ? (
            <div className={v.card}>
              <CircleCheck size={40} color="var(--success)" />
              <h2>All pairs matched</h2>
              <p>{queue.length - missed.length} correct on the first try</p>
              <div className={s.row}>
                {!!missed.length && (
                  <button className={s.button} onClick={() => begin("Flashcards", missed)}>
                    Review missed words
                  </button>
                )}
                <button className={s.action} onClick={startMatch}>
                  Play again <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <p role="status" className={v.matchPrompt}>
                {response
                  ? "Try another definition for " + vocabulary[selected!][0]
                  : selected === null
                    ? "Choose a word, then its definition"
                    : "Find the definition of " + vocabulary[selected][0]}
              </p>
              <div className={v.matchBoard}>
                {[queue, pairs].map((items, col) => (
                  <div key={col}>
                    {items.map((id) => (
                      <button
                        key={id}
                        className={s.button}
                        data-matched={matched.includes(id)}
                        data-miss={col === 1 && response === vocabulary[id][0]}
                        disabled={matched.includes(id) || (col === 1 && selected === null)}
                        aria-pressed={!col ? selected === id : undefined}
                        onClick={() => {
                          if (col) pair(id);
                          else {
                            choose(id);
                            pick("");
                          }
                        }}
                      >
                        {matched.includes(id) ? (
                          <Check size={19} aria-label="Matched" />
                        ) : (
                          vocabulary[id][col ? 2 : 0]
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className={s.page + " " + v.practice}>
          <div className={s.spread}>
            <button className={s.pill} onClick={() => begin("Word list")}>
              <ArrowLeft size={16} />
              Vocab
            </button>
            <h1>
              {quiz ? <ListChecks size={22} aria-hidden="true" /> : <Layers size={21} aria-hidden="true" />}
              {quiz ? "Quick quiz" : mode}
            </h1>
            <span className={s.muted}>
              {Math.min(pos + 1, queue.length)} of {queue.length}
            </span>
          </div>
          <div className={v.track}>
            <span style={{ width: ((pos + Number(!!response)) / queue.length) * 100 + "%" }} />
          </div>
          {complete ? (
            <div className={v.card}>
              <CircleCheck size={40} color="var(--success)" />
              <h2>{quiz ? right + " out of " + queue.length + " correct" : "Set complete"}</h2>
              <p>
                {due.length
                  ? due.length + " ready for another look today"
                  : future.length
                    ? "Your next review is " + dateLabel(reviews[vocabulary[future[0]][0]].due)
                    : "You can return to these words anytime"}
              </p>
              <div className={s.row}>
                {missed.length > 0 && (
                  <button className={s.button} onClick={() => begin("Quiz", missed)}>
                    Retry missed words
                  </button>
                )}
                {!!due.length && (
                  <button className={s.button} onClick={() => begin("Flashcards", due)}>
                    Review due words
                  </button>
                )}
                <button className={s.action} onClick={() => (quiz ? startQuiz() : begin("Flashcards", deck))}>
                  Next set <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={v.card} data-quiz={quiz} key={word}>
                {quiz ? (
                  <h2 aria-live="polite">What does “{word}” mean in this sentence?</h2>
                ) : (
                  <div aria-live="polite">
                    <em>{kind}</em>
                    <h2>{word}</h2>
                  </div>
                )}
                <p className={v.example}>
                  {sentence
                    .split(new RegExp("(" + word + ")", "i"))
                    .map((part, i) => (i === 1 ? <mark key={i}>{part}</mark> : part))}
                </p>
                {quiz ? (
                  <>
                    <div className={v.choices}>
                      {quizOptions(index, round).map(([option, , definition], i) => (
                        <button
                          key={option}
                          disabled={!!response}
                          data-result={
                            response
                              ? option === word
                                ? "correct"
                                : option === response
                                  ? "miss"
                                  : ""
                              : undefined
                          }
                          onClick={() => grade(option)}
                        >
                          <span>{"ABCD"[i]}</span>
                          {definition}
                        </button>
                      ))}
                    </div>
                    {response && (
                      <div className={s.spread + " " + v.feedback}>
                        <span role="status">
                          {response === word ? "Correct" : "“" + word + "” means " + meaning + "."}
                        </span>
                        <button className={s.action} onClick={() => move(pos + 1)}>
                          {pos + 1 === queue.length ? "Results" : "Next"}
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    )}
                  </>
                ) : shown ? (
                  <>
                    <p className={v.meaning} role="status">
                      {meaning}
                    </p>
                    <div className={s.row}>
                      <button
                        className={s.button}
                        onClick={() => {
                          record(false);
                          move(pos + 1);
                        }}
                      >
                        <RotateCcw size={16} />
                        Again today
                      </button>
                      <button
                        className={s.action}
                        onClick={() => {
                          record(true);
                          move(pos + 1);
                        }}
                      >
                        <Check size={16} />
                        Got it
                      </button>
                    </div>
                  </>
                ) : (
                  <button className={s.action} onClick={() => flip(true)}>
                    Reveal definition
                  </button>
                )}
              </div>
              {!quiz && (
                <div className={s.spread}>
                  <button
                    className={s.pill}
                    disabled={!pos}
                    aria-label="Previous word"
                    onClick={() => move(pos - 1)}
                  >
                    <ChevronLeft size={16} />
                    Back
                  </button>
                  <span className={s.muted}>
                    {review ? "Review " + (review.due <= today ? "today" : dateLabel(review.due)) : "New word"}
                  </span>
                  <button className={s.pill} aria-label="Skip word" onClick={() => move(pos + 1)}>
                    Skip
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
          <p className={s.muted}>
            {basic ? "Pro adds spaced review to your flashcards. Your progress is saved in this browser." : "Words you know return after 1, 3, 7, 14 and 30 days. Missed words stay in today’s review. Progress is saved in this browser."}
          </p>
        </div>
      )}
    </div>
  );
}
