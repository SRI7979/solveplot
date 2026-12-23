import { useState } from "react";
import styles from "./english.module.css";

type Scene = {
  title: string;
  compare: [string, string];
  captions: [string, string];
};
const scenes: Record<string, Scene> = {
  "central-ideas": {
    title: "Read past the first result",
    compare: ["Before planting", "After planting"],
    captions: [
      "Two streets get direct sun. Buildings already shade the third. What would new trees change?",
      "The first two streets cool down. The third gains little shade. A good summary needs to make room for both outcomes.",
    ],
  },
  evidence: {
    title: "What would count as evidence?",
    compare: ["Equal detection", "Fewer striped shells"],
    captions: [
      "Imagine birds peck at two shells in each row. There’s no sign here that stripes hide a shell.",
      "Now the birds find fewer striped shells on the same gravel. Only the shell pattern changed, so this result supports the claim.",
    ],
  },
  "words-in-context": {
    title: "Let the sentence define the word",
    compare: ["First sketch", "Final plan"],
    captions: [
      "An ornate design has plenty of detail. Look at the trim, the columns and the windows.",
      "The architect keeps just the essential shapes. The contrast helps explain what the author means by a spare design.",
    ],
  },
  purpose: {
    title: "What changes in the next sentence?",
    compare: ["Old map", "New discovery"],
    captions: [
      "An old map shows an island with no settlements. A reader might infer that no one lived there.",
      "Cooking pots from that same period suggest people were present. The discovery challenges the impression the map gives.",
    ],
  },
  transitions: {
    title: "Compare a prediction with a result",
    compare: ["Prediction", "Observation"],
    captions: [
      "The team predicts that water will weaken the adhesive. The wet sample should hold less weight.",
      "The wet sample actually holds twice as much as the dry one. The next sentence needs to signal a reversal.",
    ],
  },
  synthesis: {
    title: "Read the notes with a goal in mind",
    compare: ["Compare locations", "Compare ages"],
    captions: [
      "Both bridges cross the Elm River. That shared location would be useful in a sentence about a similarity.",
      "The East Bridge opened in 1920 and the West Bridge in 1950. The opening dates let you show how much older one is.",
    ],
  },
  boundaries: {
    title: "Find where each thought ends",
    compare: ["Separate clauses", "Joined sentence"],
    captions: [
      "Each part has its own subject and verb. Try reading each one as a complete sentence.",
      "A comma followed by “but” joins the two clauses and signals a contrast. A comma alone would create a comma splice.",
    ],
  },
  agreement: {
    title: "Which noun controls the verb?",
    compare: ["Full sentence", "Remove the phrase"],
    captions: [
      "Several journals can belong to one collection. The noun closest to a verb can be misleading.",
      "Read the sentence without the phrase beginning with “of.” The singular noun “collection” pairs with “provides.”",
    ],
  },
};

function Street({ planted }: { planted: boolean }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={"translate(" + (i * 144 + 6) + " 0)"}>
          <circle cx="34" cy="29" r="11" fill="var(--sun)" stroke="none" />
          <path
            d="M34 10v4m0 30v4M15 29h4m30 0h4M20 15l3 3m22 22 3 3m0-28-3 3M23 40l-3 3"
            stroke="var(--sun)"
          />
          <g className={styles.structure}>
            {i === 2 ? (
              <>
                <path d="M21 126V42h40v84M62 126V25h38v101" />
                {[0, 1, 2, 3].map((j) => (
                  <path
                    key={j}
                    d={"M30 " + (53 + j * 17) + "h7m9 0h6m18 0h7m9 0h6"}
                  />
                ))}
              </>
            ) : (
              <>
                <path d="M14 126V79L45 55l30 24v47M27 126V96h14v30m12-30h10v12H53zM10 82l35-29 35 29" />
                <path d="M84 126V91h32v35m-22-25h11v11H94z" />
              </>
            )}
          </g>
          <path
            d="M10 131h118"
            strokeWidth="7"
            stroke={planted || i === 2 ? "currentColor" : "var(--sun)"}
          />
          <path d="M10 144h118" strokeDasharray="13 8" opacity=".22" />
          <g className={styles.grow} opacity={planted ? 1 : 0}>
            <path d="M95 126V69m0 19 16-11m-16 22L78 84" />
            <path
              d="M94 39c-14 0-22 13-21 24-18 14-7 36 10 33 7 8 22 8 29-1 18 2 27-20 12-33 1-13-12-25-30-23Z"
              fill="currentColor"
              fillOpacity=".74"
            />
          </g>
        </g>
      ))}
    </>
  );
}

function Shells({ different }: { different: boolean }) {
  return (
    <>
      {[0, 1].map((row) => (
        <g key={row} transform={"translate(0 " + (row * 73 + 1) + ")"}>
          <rect
            x="15"
            y="12"
            width="414"
            height="64"
            rx="20"
            fill="var(--paper)"
            stroke="var(--border)"
          />
          {Array.from({ length: 28 }, (_, i) => (
            <ellipse
              key={i}
              cx={23 + ((i * 71) % 395)}
              cy={21 + ((i * 59) % 44)}
              rx={2 + (i % 4)}
              ry={2 + (i % 2)}
              stroke="none"
              fill="var(--subtle)"
              opacity=".25"
            />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={"translate(" + (68 + i * 76) + " 44)"}>
              <circle r="20" fill="var(--surface)" stroke="var(--subtle)" />
              <path
                d="M3 19C-14 18-19-2-8-10C5-20 19-2 9 7C0 15-8 4-3-2q5-5 7 0"
                stroke="var(--subtle)"
              />
              {row === 1 && (
                <path
                  d="M-17-10l9-7m-11 17 19-19M-17 10 10-17M-12 16 16-12M-3 19 19-3M7 18l11-11"
                  strokeWidth="3"
                />
              )}
              {(i === 1 || i === 3) && (
                <g
                  opacity={different && row === 1 && i === 3 ? 0 : 1}
                  className={styles.grow}
                >
                  <circle cx="17" cy="-16" r="10" fill="currentColor" />
                  <path
                    d="m12-16 4 4 6-8"
                    stroke="var(--paper)"
                    strokeWidth="2.5"
                  />
                </g>
              )}
            </g>
          ))}
        </g>
      ))}
    </>
  );
}

function Building({ simple }: { simple: boolean }) {
  return (
    <g transform="translate(61 0)">
      <path
        d="M10 142h302M33 140V59h256v81M28 57 161 11l133 46Z"
        className={styles.structure}
      />
      <path
        d="M137 141V87a24 24 0 0 1 48 0v54M67 89h35v31H67zm154 0h35v31h-35z"
        fill="currentColor"
        fillOpacity=".17"
      />
      <g opacity={simple ? 0 : 1} className={styles.grow}>
        <path d="M27 64h269M47 52l114-34 114 34ZM81 49h160M131 140V85a30 28 0 0 1 60 0v55M161 64v76m-15-41h30m-92-11v32m-17-16h35m136-15v31m-17-16h35M55 82l30-10 27 10M210 82l28-10 30 10" />
        {[44, 118, 204, 278].map((x) => (
          <path
            key={x}
            transform={"translate(" + x + " 0)"}
            d="M-4 72v61h8V72m-12 62H8M-9 68H9M-9 138H9"
          />
        ))}
        <circle cx="161" cy="35" r="9" />
        <path d="M152 35h18m-9-9v18" />
      </g>
    </g>
  );
}

function Island({ discovery }: { discovery: boolean }) {
  return (
    <g>
      <rect
        x="85"
        y="11"
        width="270"
        height="136"
        rx="12"
        fill="var(--paper)"
        stroke="var(--border)"
      />
      <path
        d="M152 112c-23-5-21-26 4-34s1-24 30-32 49 20 74 1 60 3 43 33-42 13-44 34-46 14-63 2-22 6-44-4Z"
        fill="currentColor"
        fillOpacity=".16"
      />
      <path d="M110 36v26m-10-13h20m-16 5 6-16 6 16M206 76l6-10 6 10-6-3Zm12 2 7-11 7 11-7-3Zm-45 13 6-9 6 9-6-3Z" />
      <path
        d="M114 120q5-5 10 0t10 0m125-88q6-4 12 0t12 0m26 77q6-4 12 0t12 0"
        opacity=".55"
      />
      <g opacity={discovery ? 1 : 0} className={styles.grow}>
        <path d="m227 94 98-29" strokeDasharray="3 6" />
        <circle cx="227" cy="94" r="5" fill="currentColor" />
        <circle cx="338" cy="80" r="59" fill="var(--surface)" />
        <path
          d="M316 46h44v9h-5c0 19 19 12 14 33q-6 21-17 26h-28q-10-4-16-26c-4-16 15-18 14-33h-6ZM322 55h33M308 83h61M313 97h50m-50-13 7 11 9-11 9 11 10-11 9 11 8-11"
          fill="currentColor"
          fillOpacity=".14"
        />
      </g>
    </g>
  );
}

function Weights({ observed }: { observed: boolean }) {
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={"translate(" + (120 + i * 200) + " 0)"}>
          <rect
            x="-77"
            y="13"
            width="154"
            height="12"
            rx="5"
            className={styles.structure}
          />
          <rect
            x="-47"
            y="26"
            width="94"
            height="10"
            rx="4"
            fill="currentColor"
            fillOpacity=".5"
          />
          <path d="M0 38v17" />
          {[0, 1, 2, 3].map((n) => (
            <rect
              key={n}
              className={styles.grow}
              x="-36"
              y={53 + 17 * n}
              width="72"
              height="13"
              rx="4"
              fill="currentColor"
              fillOpacity=".23"
              opacity={n < (i === 0 ? 2 : observed ? 4 : 1) ? 1 : 0}
            />
          ))}
          {i === 1 && (
            <path
              d="M-61 42q-13 19 0 19 13 0 0-19Zm119 12q-11 18 0 18 11 0 0-18Z"
              fill="currentColor"
              fillOpacity=".3"
            />
          )}
          <text x="0" y="143">
            {i ? "Wet" : "Dry"}
          </text>
        </g>
      ))}
    </>
  );
}

function Bridges({ age }: { age: boolean }) {
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={"translate(" + (i * 219 + 2) + " 0)"}>
          <g className={styles.structure}>
            <path d="M15 106H199M24 106V92h166v14m-150 0a67 47 0 0 1 134 0" />
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <path
                key={n}
                d={
                  "M" +
                  (53 + n * 18) +
                  " 92v-" +
                  (11 + (3 - Math.abs(n - 3)) * 7)
                }
              />
            ))}
          </g>
          <text x="107" y="41">
            {i ? "West" : "East"}
            {age ? (i ? " · 1950" : " · 1920") : ""}
          </text>
        </g>
      ))}
      <path
        d="M13 122q15-9 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0"
        strokeWidth="4"
        opacity={age ? 0.28 : 1}
      />
      {!age && (
        <text x="222" y="150">
          Elm River
        </text>
      )}
    </>
  );
}

function Language({
  agreement,
  active,
}: {
  agreement: boolean;
  active: boolean;
}) {
  if (agreement)
    return (
      <g>
        {[0, 1, 2].map((i) => (
          <g
            key={i}
            transform={
              "translate(" + (128 + i * 55) + " " + (101 - i * 23) + ")"
            }
            opacity={active ? 0.45 : 1}
          >
            <path
              d="M120 0H12C-4 0-4 24 12 24h108V0Z"
              className={styles.structure}
            />
            <path d="M115 5H14C6 5 6 19 14 19h101m-9-9H19" />
          </g>
        ))}
        <path
          d="M109 23H95v115h14M350 23h14v115h-14"
          opacity={active ? 1 : 0}
        />
        <path
          d="M136 31h145q12 0 12 12v10l-6-6-6 6V40H136z"
          fill="currentColor"
          fillOpacity=".36"
        />
      </g>
    );
  return (
    <g>
      {[0, 1].map((i) => (
        <g key={i} transform={"translate(" + (i ? 267 : 22) + " 35)"}>
          <rect
            x="0"
            y="0"
            width="152"
            height="84"
            className={styles.structure}
            rx="11"
          />
          <path
            d="M17 24h61m-61 17h118M17 58h89"
            strokeWidth="5"
            opacity={i ? 0.7 : 1}
          />
        </g>
      ))}
      {active ? (
        <>
          <path d="M174 77h93" />
          <rect
            x="184"
            y="55"
            width="73"
            height="44"
            rx="12"
            fill="var(--paper)"
          />
          <text x="221" y="84">
            , but
          </text>
        </>
      ) : (
        <circle cx="220" cy="84" r="6" fill="currentColor" />
      )}
    </g>
  );
}

export function EnglishArt({
  slug,
  active = true,
}: {
  slug: string;
  active?: boolean;
}) {
  const picture =
    slug === "central-ideas" ? (
      <Street planted={active} />
    ) : slug === "evidence" ? (
      <Shells different={active} />
    ) : slug === "words-in-context" ? (
      <Building simple={active} />
    ) : slug === "purpose" ? (
      <Island discovery={active} />
    ) : slug === "transitions" ? (
      <Weights observed={active} />
    ) : slug === "synthesis" ? (
      <Bridges age={active} />
    ) : (
      <Language agreement={slug === "agreement"} active={active} />
    );
  return (
    <svg
      className={styles.scene}
      aria-hidden="true"
      viewBox="0 0 444 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {picture}
    </svg>
  );
}

export function EnglishExplorer({ slug }: { slug: string }) {
  const [option, setOption] = useState(0);
  const scene = scenes[slug];
  return (
    <figure className={styles.explorer}>
      <div className={styles.stage}>
        <EnglishArt slug={slug} active={!!option} />
        {slug === "boundaries" && (
          <p>
            The archive closes at five<mark>{option ? ", but" : "."}</mark>{" "}
            {option ? "researchers" : "Researchers"} can request digital copies
            at any hour.
          </p>
        )}
        {slug === "agreement" && (
          <p>
            <mark>The collection</mark> {!option && "of handwritten journals "}
            <mark>provides</mark> a detailed record of the voyage.
          </p>
        )}
      </div>
      <div
        className={styles.switcher}
        role="group"
        aria-label={scene.title}
        data-second={option === 1}
      >
        {scene.compare.map((label, index) => (
          <button
            type="button"
            key={label}
            aria-pressed={option === index}
            onClick={() => setOption(index)}
          >
            {label}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite" key={option}>
        {scene.captions[option]}
      </figcaption>
    </figure>
  );
}
export function englishTitle(slug: string) {
  return scenes[slug].title;
}
