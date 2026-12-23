import a from "./card-art.module.css";

type Motif = "cards" | "book" | "match" | "attempts" | "accuracy" | "review" | "streak";

/** Quiet graphite linework with a single identifying detail in each activity's color. */
export default function CardArt({ motif, className }: { motif: Motif; className: string }) {
  return (
    <svg
      className={className + " " + a.drawing}
      data-motif={motif}
      viewBox="0 0 124 104"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {motif === "cards" && (
        <>
          <g transform="rotate(-15 49 58)">
            <rect x="10" y="19" width="68" height="81" rx="10" />
            <path d="M22 33H52M22 41H42" />
          </g>
          <g transform="rotate(8 74 61)">
            <rect x="35" y="9" width="70" height="85" rx="10" fill="var(--art-paper)" />
            <path d="M46 80H74M87 80H94" />
            <path className={a.accent} strokeWidth="3.3" d="M53 62 66 30l13 32M57 52H75M50 62h7m18 0h7" />
            <path className={a.accent} d="M84 31c5 0 8-3 8-8 0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-8-8Z" />
          </g>
        </>
      )}
      {motif === "book" && (
        <g transform="rotate(11 63 57)">
          <path d="M7 26h6m101 0h4v63q-31-8-56 5Q38 81 7 89ZM62 28V89" />
          <path d="M12 18Q40 13 62 28Q84 13 112 18V81Q82 76 62 89Q42 76 12 81Z" fill="var(--art-paper)" />
          <path d="M62 28V89M23 32Q37 31 51 37M23 43Q37 42 51 48M23 54Q33 53 42 56M74 36q13-6 26-5" />
          <path className={a.accent} strokeWidth="3.8" d="m75 57 8 8 18-21" />
          <path className={a.accent} d="M33 17v12l5-3 5 5V19" fill="var(--art-accent)" />
        </g>
      )}
      {motif === "match" && (
        <g transform="rotate(-15 62 56)">
          <circle cx="42" cy="56" r="35" />
          <circle cx="82" cy="56" r="35" />
          <path
            className={a.accent}
            fill="var(--art-tint)"
            d="M62 27.3a35 35 0 0 1 0 57.4 35 35 0 0 1 0-57.4Z"
          />
          <path d="M23 52h12m-12 8h12m54-8h12m-12 8h12" />
          <path className={a.accent} strokeWidth="3.4" d="m54 57 5 5 11-13" />
        </g>
      )}
      {motif === "attempts" && (
        <>
          <g transform="rotate(-10 62 54)">
            <rect x="26" y="13" width="68" height="87" rx="12" fill="var(--art-paper)" />
            <path d="M38 33h44m-44 12h26m-26 12h14" />
            <circle cx="84" cy="78" r="23" fill="var(--art-paper)" />
            <path className={a.accent} strokeWidth="5" d="m73 78 7 7 15-15" />
          </g>
        </>
      )}
      {motif === "accuracy" && (
        <>
          {[42, 30, 17].map((r) => (
            <circle key={r} cx="57" cy="59" r={r} />
          ))}
          <path className={a.accent} strokeWidth="3.5" d="M57 59 97 19m-9 9 2-14 13-10-1 11 12-1-14 14Z" />
          <circle cx="57" cy="59" r="4" fill="var(--art-accent)" stroke="none" />
        </>
      )}
      {motif === "review" && (
        <g transform="rotate(13 62 54)">
          <rect x="25" y="13" width="75" height="91" rx="11" />
          <path d="M39 30h18m-18 14h16M39 65h47M39 78h27" />
          <path className={a.accent} fill="var(--art-tint)" d="M68 13h17v38l-8.5-8-8.5 8Z" />
        </g>
      )}
      {motif === "streak" && (
        <>
          <path d="M60 101C14 97 16 55 39 36q0 12 8 19C44 33 71 29 61 4q29 15 23 46l11-12c17 28 5 61-35 63Z" />
          <path
            className={a.accent}
            fill="var(--art-tint)"
            d="M62 101c-27-4-14-25-4-31l1 9q11-8 8-25c16 18 21 41-5 47Z"
          />
        </>
      )}
    </svg>
  );
}
