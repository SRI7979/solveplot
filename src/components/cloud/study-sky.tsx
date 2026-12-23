import { useId } from "react";
import type { Scene } from "./section-skies";
import { SkyDetails, SkyHorizon } from "./sky-details";
import { landscape } from "./scenery";
import s from "./study-sky.module.css";

// Three planes of hand-drawn cloud contours. Each one moves as a single layer.
export default function StudySky({ scene }: { scene: Scene | "tutor" }) {
  const id = useId();
  const foreground = landscape(scene, id);
  return (
    <div className={s.sky} data-scene={scene} data-landscape={foreground ? "" : undefined} aria-hidden="true">
      <svg className={s.scene} viewBox="0 0 710 210" preserveAspectRatio="xMaxYMid slice" fill="none">
        <defs>
          <linearGradient id={id + "lit"} x1="0" y1="0" x2=".05" y2="1">
            <stop stopColor="var(--lit)" />
            <stop offset=".64" stopColor="var(--lit-mid)" />
            <stop offset="1" stopColor="var(--shade)" />
          </linearGradient>
          <linearGradient id={id + "under"} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--edge)" />
            <stop offset=".52" stopColor="var(--shade)" />
            <stop offset="1" stopColor="var(--deep)" />
          </linearGradient>
          <radialGradient id={id + "sun"}>
            <stop stopColor="var(--horizon)" stopOpacity=".56" />
            <stop offset="1" stopColor="var(--horizon)" stopOpacity="0" />
          </radialGradient>
          <path id={id + "star"} d="M0 -9Q1 -1 6 0Q1 1 0 9Q-1 1 -6 0Q-1 -1 0 -9" fill="#fffce8" />
        </defs>
        {!foreground && <ellipse cx="501" cy="132" rx="233" ry="146" fill={"url(#" + id + "sun)"} />}
        {scene !== "tutor" && <SkyHorizon scene={scene} id={id} />}
        <g fill="var(--lit)" opacity=".6" className={s.high}>
          <path d="M98 107q102 -11 139 -20l-32 2 83 -11 -31 3q6 -6 27 -6l76 -12q-5 7 -33 9l37 -1 -144 25 29 -3zM244 120l89 -13 42 -2 -84 13zM590 34q52 -8 72 -16l-30 4 86 -27 25 4z" />
          <path d="m274 10 162 18 29 7-94 -10 20 4zM325 134q59 -13 86 -13l-9 5zM568 62l36 -7 -20 6z" />
        </g>
        {foreground ?? (
          <>
            <g className={s.far}>
              <path
                fill={"url(#" + id + "lit)"}
                d="M110 179q16 -12 40 -9 4 -16 26 -12 8 -16 21 -9 13 -35 45 -20 11 -22 23 -12 -2 -14 20 -10 11 -9 18 3 17 -3 27 10 21 -9 31 12 3 -4 12 -2 0 -16 18 -15 -1 -13 12 -11 6 -15 18 -14 9 -23 24 -19 2 -13 15 -10 5 -10 24 -4 20 2 18 20 16 -1 23 14 14 -19 35 -14 7 -17 29 -11 0 -17 13 -18 -4 -15 15 -15 3 -26 25 -22 2 -15 25 -17 7 -12 19 -8 17 -8 32 8 5 8 10 15 20 -7 40 6V240H110Z"
              />
              <path
                fill="var(--edge)"
                d="M190 174q46 -37 70 -27 4 -28 28 -28 19 -4 20 12 29 -5 34 21 35 -14 47 -5 8 -10 21 -9 -6 -31 26 -36l-1 -10 12 -7q17 -18 34 -9l6 17q14 -2 19 20l65 -14 1 -19 24 3q-7 -19 21 -25 -6 -19 13 -21 1 -14 17 -14 20 -23 46 -8l10 9 41 -3 10 208H190Z"
              />
              <path
                fill="var(--shade)"
                d="M300 190q42 -47 125 -27 -3 -29 47 -33l37 2q35 -48 101 -31 6 -25 19 -21 -12 -16 14 -25 -4 -18 34 -16 9 -12 23 4l56 -3 4 190H300Z"
              />
              <path
                fill="var(--lit)"
                d="M629 45q9 -18 28 -16l9 4 -20 2zM470 59q4 -16 26 -8l-11 1zM214 116q7 -16 22 -9l-6 6zM321 112q2 -16 20 -8zM528 46l11 -7 19 -3 -6 6z"
              />
            </g>
            <g fill="#fffdee" className={s.glints}>
              {[
                [421, 48],
                [562, 37],
                [397, 123],
                [613, 75],
                [353, 103],
                [513, 16],
              ].map(([x, y], i) => (
                <use
                  key={x}
                  href={"#" + id + "star"}
                  transform={"translate(" + x + " " + y + ") scale(" + (i % 2 === 0 ? 1 : 0.6) + ")"}
                />
              ))}
              <circle cx="447" cy="32" r="1.4" />
              <circle cx="429" cy="61" r="1.9" />
              <circle cx="575" cy="47" r="1.8" />
            </g>
            <g className={s.near}>
              <path
                fill={"url(#" + id + "lit)"}
                d="M40 233q6 -31 50 -33 14 -19 42 -17 6 -17 38 -13 23 -16 56 -1 14 -30 50 -21 0 -17 23 -14 9 -15 30 -10 9 -19 27 -9 23 -6 33 10 15 -6 23 11 28 -11 45 16 12 -8 38 -2 10 -14 26 -7 14 -24 43 -18 -5 -20 22 -21 13 -15 27 -6 6 -20 26 -14 -2 -12 19 -16 4 -22 24 -16 18 -25 52 -12l34 46v159Z"
              />
              <path
                fill={"url(#" + id + "under)"}
                d="M36 240q29 -54 85 -36 9 -16 47 -17 6 -19 36 -6l18 5 27 -16 11 2q22 -13 35 -5 -6 -24 28 -24 20 -21 49 -7l-13 3 5 6q43 -12 62 20l21 4q21 -15 48 -1 13 -10 36 -7 12 -17 43 -12l-24 8q18 0 24 9l32 -23q-16 -3 -29 2 14 -20 36 -17 7 -26 38 -22 7 -11 18 -8 -4 -13 17 -15 1 -14 28 -13 24 -23 55 -5v187Z"
              />
              <path
                fill="var(--lit)"
                d="M445 187q27 -13 55 -5 6 -7 23 -5l-7 7 -40 2zM614 130q14 -11 27 -12 9 -10 20 -5l-6 5zM359 166q5 -20 38 -9l-20 3zM675 102q5 -11 25 -17l15 2 -32 18z"
              />
              <path
                fill="var(--deep)"
                opacity=".5"
                d="M220 240q3 -46 70 -37 12 -24 42 -20 24 -3 44 14 17 -7 52 10 38 -17 72 1 42 -22 64 -14 17 -22 48 -16 0 -11 26 -12 22 -24 53 -19 3 -21 60 -27l6 120Z"
              />
            </g>
          </>
        )}
        {scene !== "tutor" && <SkyDetails scene={scene} />}
      </svg>
    </div>
  );
}
