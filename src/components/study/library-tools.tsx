"use client";

import { PlanBadge } from "../plan-badge";
import { usePreview } from "../plan-simulation";
import { blockFeature } from "../preview-actions";
import { sampleSheet, locked } from "@/lib/billing/preview-gates";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CopyPlus,
  Download,
  FileText,
  Layers,
  Maximize,
  Minimize,
  Minus,
  PencilLine,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { vocabulary, intervals } from "@/content/vocabulary";
import { plusDays } from "@/lib/study-plan";
import { useStudyData, useStudyDay } from "./use-study-data";
import { StudyBuddy, StudyIntro } from "./study-buddy";
import guides from "./library-guides.json";
import s from "./study.module.css";
import l from "./library-tools.module.css";

const subscribeOnce = () => () => {};
type Guide = (typeof guides)[number];
const groups = [
  { title: "Reading and Writing", subjects: ["English"] },
  { title: "Math (with Desmos)", subjects: ["Math", "Desmos"] },
];

export default function LibraryTools({ scope, tool }: { scope: string; tool: "sheets" | "cards" }) {
  const [query, search] = useState("");
  const [selected, open] = useState<Guide>();
  // Don't mount paid images or download links before the browser has resolved access.
  const ready = useSyncExternalStore(
    subscribeOnce,
    () => true,
    () => process.env.NODE_ENV !== "development",
  );
  const preview = usePreview();
  const limited = !ready || locked(preview, "sheets");
  if (tool === "cards") return <Flashcards scope={scope} />;

  const terms = query
    .toLowerCase()
    .split(/[\s()]+/)
    .filter(Boolean);
  const results = guides.filter((guide) => {
    const text = [
      guide.subject,
      guide.subject === "English" ? "Reading and Writing" : "Math",
      guide.title,
      guide.summary,
      guide.headline,
      guide.pitch,
      guide.exercise,
      ...guide.choices,
      guide.answer,
      ...guide.rules.flat(),
      ...guide.steps.flat(),
      guide.trap,
      ...guide.check,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  return (
    <section className={l.shelf}>
      <StudyIntro pose="sheets" title="A page for each topic">
        Review the rules, follow a worked example and try the last question on your own. Print a single topic
        or download the full set.
      </StudyIntro>
      <div className={l.shelfActions}>
        <label className={l.search} data-textbox="">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search cheat sheets"
            aria-label="Search cheat sheets"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {limited ? (
          <button className={s.pill} onClick={() => blockFeature("sheets")}>
            <PlanBadge feature="sheets" /> Download all {guides.length} sheets
          </button>
        ) : (
          <a href="/cheat-sheets/solveplot-sat.pdf" download className={s.pill}>
            <Download size={16} aria-hidden="true" /> Download all {guides.length} sheets
          </a>
        )}
      </div>
      {results.length === 0 && (
        <div className={l.empty} role="status">
          <StudyBuddy pose="analysis" />
          <h2>No matching cheat sheets</h2>
          <p>Try a topic such as quadratics or reading.</p>
          <button className={s.pill} onClick={() => search("")}>
            Clear search
          </button>
        </div>
      )}
      {groups.map(({ title, subjects }) => {
        const group = results.filter((g) => subjects.includes(g.subject));
        return (
          group.length > 0 && (
            <section key={title}>
              <div className={l.groupHeading}>
                <h2>{title}</h2>
                <span className={s.muted}>
                  {group.length} {group.length === 1 ? "cheat sheet" : "cheat sheets"}
                </span>
              </div>
              <div className={l.sheets}>
                {group.map((g) => (
                  <button
                    key={g.id}
                    className={l.thumbnail}
                    onClick={() => {
                      if (g.id !== sampleSheet && blockFeature("sheets")) return;
                      open(g);
                    }}
                    aria-haspopup="dialog"
                  >
                    <span className={l.frame}>
                      {limited && g.id !== sampleSheet ? (
                        <>
                          <span className={l.paper} aria-hidden="true" />
                          <span className={l.cover}>
                            <span>
                              <PlanBadge feature="sheets" /> Unlock with Pro
                            </span>
                          </span>
                        </>
                      ) : (
                        <Image
                          src={"/cheat-sheets/" + g.id + "-preview.png"}
                          width={408}
                          height={528}
                          unoptimized
                          alt=""
                        />
                      )}
                    </span>
                    <span>{g.title}</span>
                  </button>
                ))}
              </div>
            </section>
          )
        );
      })}
      {selected && (!limited || selected.id === sampleSheet) && (
        <Reader guide={selected} back={() => open(undefined)} />
      )}
    </section>
  );
}

function Reader({ guide, back }: { guide: Guide; back: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(100);
  const [full, expand] = useState(false);
  useEffect(() => {
    const dialog = modal.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  function resize(value: number) {
    const pane = scroller.current;
    if (!pane) return;
    const x = (pane.scrollLeft + pane.clientWidth / 2) / pane.scrollWidth;
    const y = pane.scrollTop / pane.scrollHeight;
    setZoom(value);
    requestAnimationFrame(() => {
      pane.scrollLeft = x * pane.scrollWidth - pane.clientWidth / 2;
      pane.scrollTop = y * pane.scrollHeight;
    });
  }
  return (
    <dialog
      className={l.reader}
      data-sheet-view=""
      data-full={full}
      aria-labelledby="sheet-title"
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        if (full) expand(false);
        else back();
      }}
    >
      <style media="print">{`
        @page { size: letter; margin:0; }
        html,body,body :has([data-sheet-view]),[data-sheet-view],[data-sheet-view] div {
          display:block!important; position:static!important; width:100%!important; height:auto!important;
          max-width:none!important; max-height:none!important; overflow:visible!important; padding:0!important;
          background:white!important; border:0!important; margin:0!important; container-type:normal!important;
          box-shadow:none!important; transform:none!important;
        }
        body :has([data-sheet-view]) > :not(:has([data-sheet-view])):not([data-sheet-view]),
        body > :not(:has([data-sheet-view])), [data-sheet-view] > div:not(:has(img)), [data-sheet-view] article {
          display:none!important;
        }
        [data-sheet-view]::backdrop { background:none; backdrop-filter:none; }
        [data-sheet-view] img { width:100%!important; height:auto!important; box-shadow:none!important; }
      `}</style>
      <div className={l.toolbar}>
        <button onClick={back} aria-label="Back to cheat sheets" title="Back to cheat sheets">
          <ArrowLeft size={18} />
        </button>
        <h2 id="sheet-title">{guide.title}</h2>
        <div className={l.zoom}>
          <button
            disabled={zoom <= 50}
            onClick={() => resize(zoom - 25)}
            aria-label="Zoom out"
            title="Zoom out"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => resize(100)}
            title="Reset zoom"
            aria-label={"Reset zoom, currently " + zoom + "%"}
          >
            {zoom}%
          </button>
          <button
            disabled={zoom >= 300}
            onClick={() => resize(zoom + 25)}
            aria-label="Zoom in"
            title="Zoom in"
          >
            <Plus size={16} />
          </button>
        </div>
        <button
          onClick={() => expand(!full)}
          aria-label={full ? "Exit fullscreen" : "Fullscreen"}
          title={full ? "Exit fullscreen" : "Fullscreen"}
        >
          {full ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
        <button onClick={() => window.print()} title="Print" aria-label="Print">
          <Printer size={17} />
        </button>
        <a
          className={l.download}
          href={"/cheat-sheets/" + guide.id + ".pdf"}
          download={"SolvePlot-" + guide.id + ".pdf"}
        >
          <Download size={17} />
          Download PDF
        </a>
      </div>
      <div className={l.viewer} tabIndex={0} ref={scroller} aria-label="Cheat sheet">
        <div className={l.paperWidth}>
          <Image
            key={guide.id}
            src={"/cheat-sheets/" + guide.id + "-view.png"}
            width={1632}
            height={2112}
            loading="eager"
            unoptimized
            alt=""
            style={{ width: zoom + "%" }}
          />
        </div>
        <article className={l.transcript}>
          <p>{guide.summary}</p>
          <h3>{guide.headline}</h3>
          <p>
            {guide.pitch} {guide.formula}
          </p>
          <p>{guide.alt}</p>
          {guide.rules.map(([term, text]) => (
            <p key={term}>
              <strong>{term}.</strong> {text}
            </p>
          ))}
          <h3>Worked example</h3>
          <p>{guide.exercise}</p>
          <ol type="A">
            {guide.choices.map((choice) => (
              <li key={choice}>{choice}</li>
            ))}
          </ol>
          {guide.steps.map(([term, text]) => (
            <p key={term}>
              <strong>{term}.</strong> {text}
            </p>
          ))}
          <p>
            <strong>Answer {"ABCD"[guide.correct]}.</strong> {guide.answer}
          </p>
          <h3>Common trap</h3>
          <p>{guide.trap}</p>
          <h3>Try it</h3>
          <p>{guide.check[0]}</p>
          <p>{guide.check[1]}</p>
        </article>
      </div>
    </dialog>
  );
}

type Card = {
  id: string;
  front: string;
  back: string;
  due?: string;
  level?: number;
};
function useDeck(scope: string) {
  const [deck, save] = useStudyData<Card[]>(scope, "my-cards", []);
  function add(cards: Card[]) {
    save((previous) => [...cards.filter((card) => !previous.some((x) => x.id === card.id)), ...previous]);
  }
  return { deck, save, add };
}
function Flashcards({ scope }: { scope: string }) {
  const { deck, add, save } = useDeck(scope);
  const [favorites] = useStudyData<string[]>(scope, "vocab-set", []);
  const today = useStudyDay("");
  const [editing, edit] = useState<Card>();
  const form = useRef<HTMLFormElement>(null);
  const [removeId, remove] = useState("");
  const [importing, showTopics] = useState(false);
  const [queue, setQueue] = useState<string[]>();
  const [flipped, flip] = useState(false);
  const review = useRef<HTMLElement>(null);
  const due = deck.filter((c) => !c.due || c.due <= today);
  const imports = vocabulary
    .filter(([w]) => favorites.includes(w) && !deck.some((c) => c.id === "word-" + w))
    .map(([w, type, meaning, sentence]) => ({
      id: "word-" + w,
      front: w,
      back: type + " · " + meaning + "\n\n" + sentence,
    }));
  function start(list: Card[]) {
    setQueue(list.map((c) => c.id));
    requestAnimationFrame(() => review.current?.scrollIntoView({ block: "nearest" }));
    flip(false);
    edit(undefined);
    remove("");
  }
  const current = queue?.map((id) => deck.find((c) => c.id === id)).find(Boolean);
  function rate(card: Card, known: boolean) {
    const level = known ? Math.min(intervals.length, (card.level ?? 0) + 1) : 0;
    if (!known || !card.due || card.due <= today)
      save((items) =>
        items.map((x) =>
          x.id === card.id
            ? {
                ...x,
                level,
                due: plusDays(today, level ? intervals[level - 1] : 0),
              }
            : x,
        ),
      );
    setQueue(queue?.filter((id) => id !== card.id));
    flip(false);
  }
  function commit(card: Card) {
    const entry = {
      id: card.id || crypto.randomUUID(),
      front: card.front.trim(),
      back: card.back.trim(),
    };
    if (card.id) save((items) => items.map((x) => (x.id === entry.id ? entry : x)));
    else add([entry]);
    edit(undefined);
  }
  const isEmpty = !deck.length && !editing;
  if (queue)
    return (
      <section ref={review} className={l.study + " " + s.stack}>
        <div className={s.spread}>
          <button className={s.pill} onClick={() => setQueue(undefined)}>
            <ArrowLeft size={16} />
            My deck
          </button>
          <span className={s.muted} aria-live="polite">
            {queue.length} remaining
          </span>
        </div>
        {current ? (
          <>
            <button key={current.id} className={l.flip} onClick={() => flip(!flipped)}>
              <span>
                <Layers size={17} aria-hidden="true" /> {flipped ? "Back" : "Front"}
              </span>
              <strong aria-live="polite" key={String(flipped)}>
                {flipped ? current.back : current.front}
              </strong>
              <span>
                <RotateCcw size={15} />
                {flipped ? "Show front" : "Show answer"}
              </span>
            </button>
            {flipped && (
              <div className={s.row + " " + l.grade}>
                <button className={s.button} onClick={() => rate(current, false)}>
                  Review again
                </button>
                <button className={s.action} onClick={() => rate(current, true)}>
                  Got it <Check size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className={s.stack}>
            <StudyIntro pose="celebrate" title="Round complete">
              {due.length
                ? due.length + (due.length === 1 ? " card is" : " cards are") + " ready to review."
                : "Your deck is up to date."}
            </StudyIntro>
            {due.length > 0 && (
              <button className={s.action} onClick={() => start(due)}>
                Review remaining cards
              </button>
            )}
          </div>
        )}
      </section>
    );
  return (
    <section className={s.stack}>
      <StudyIntro pose="cards" title={isEmpty ? "What do you want to remember?" : "My deck"}>
        {isEmpty
          ? "Write your first card or import saved words and cheat sheet rules. Cards you miss come back for review today."
          : deck.length +
            (deck.length === 1 ? " card" : " cards") +
            " · " +
            due.length +
            " due today · Saved in this browser"}
      </StudyIntro>
      <div className={isEmpty ? l.emptyActions : s.spread} hidden={!!editing}>
        <div className={s.row}>
          {deck.length > 0 && !editing && (
            <button className={s.action} onClick={() => start(due.length ? due : deck)}>
              {due.length ? "Review due cards" : "Practice all"}
              <ArrowRight size={16} />
            </button>
          )}
          {!editing && (
            <button
              className={deck.length ? s.pill : s.action}
              onClick={() => {
                remove("");
                edit({ id: "", front: "", back: "" });
              }}
            >
              <Plus size={16} />
              New card
            </button>
          )}
        </div>
      </div>
      {editing && (
        <form
          ref={form}
          className={s.panel + " " + s.stack + " " + l.form}
          onSubmit={(e) => {
            e.preventDefault();
            commit(editing);
          }}
        >
          <div className={s.spread}>
            <h3>{editing.id ? "Edit card" : "New card"}</h3>
            <button
              type="button"
              aria-label="Cancel editing"
              className={s.pill}
              onClick={() => edit(undefined)}
            >
              <X size={16} />
            </button>
          </div>
          <label>
            Front
            <input
              autoFocus
              maxLength={160}
              required
              placeholder="A term or question"
              value={editing.front}
              onChange={(e) => edit({ ...editing, front: e.target.value })}
            />
          </label>
          <label>
            Back
            <textarea
              maxLength={700}
              rows={3}
              required
              placeholder="Definition, formula or explanation"
              value={editing.back}
              onChange={(e) => edit({ ...editing, back: e.target.value })}
            />
          </label>
          <div className={s.row}>
            <button className={s.action} disabled={!editing.front.trim() || !editing.back.trim()}>
              Save card
            </button>
            <button type="button" className={s.pill} onClick={() => edit(undefined)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {!editing && (
        <div className={isEmpty ? l.emptyActions : s.row}>
          {imports.length ? (
            <button className={s.pill} onClick={() => add(imports)}>
              <CopyPlus size={16} />
              Import {imports.length} saved {imports.length === 1 ? "word" : "words"}
            </button>
          ) : (
            <Link href="/vocab" className={s.pill}>
              <Bookmark size={16} />
              Bookmark vocabulary
            </Link>
          )}
          <button className={s.pill} aria-expanded={importing} onClick={() => showTopics(!importing)}>
            <FileText size={16} />
            Add from cheat sheets
          </button>
        </div>
      )}
      {importing && !editing && (
        <section className={l.topics} aria-label="Import cheat sheet rules">
          {guides.map((guide) => {
            const rules = guide.rules
              .map(([term, back], i) => ({ id: guide.id + "-" + i, front: guide.title + " · " + term, back }))
              .filter((rule) => !deck.some((c) => c.id === rule.id));
            return (
              <button key={guide.id} className={s.button} disabled={!rules.length} onClick={() => add(rules)}>
                {guide.title}
                {rules.length ? <Plus size={16} /> : <Check size={16} aria-label="Added" />}
              </button>
            );
          })}
        </section>
      )}
      {!!deck.length && (
        <ul className={l.deck}>
          {deck.map((card) => (
            <li key={card.id}>
              <button disabled={!!editing} className={l.cardStart} onClick={() => start([card])}>
                <span>{card.front}</span>
                <small>
                  {!card.due
                    ? "New"
                    : card.due <= today
                      ? "Due today"
                      : "Next review " +
                        new Date(card.due + "T12:00:00").toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                </small>
              </button>
              {editing ? null : removeId === card.id ? (
                <>
                  <button
                    className={s.button}
                    onClick={() => {
                      save((prev) => prev.filter((x) => x.id !== card.id));
                      remove("");
                    }}
                  >
                    Delete card
                  </button>
                  <button aria-label="Cancel deletion" className={s.pill} onClick={() => remove("")}>
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={s.pill}
                    aria-label={"Edit " + card.front}
                    onClick={() => {
                      edit(card);
                      remove("");
                      requestAnimationFrame(() => form.current?.scrollIntoView({ block: "nearest" }));
                    }}
                  >
                    <PencilLine size={15} />
                  </button>
                  <button
                    className={s.pill}
                    aria-label={"Delete " + card.front}
                    onClick={() => {
                      edit(undefined);
                      remove(card.id);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
