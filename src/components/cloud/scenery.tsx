import type { Scene } from "./section-skies";
import s from "./scenery.module.css";

function Stars() {
  return (
    <g fill="#f8fffd">
      {Array.from({ length: 52 }, (_, i) => (
        <circle
          key={i}
          cx={320 + ((89 * i) % 393)}
          cy={(i * 17 + i * i * 3) % 136}
          r={i % 7 === 0 ? 1.6 : 0.8}
          opacity={i % 3 === 0 ? 0.55 : 0.9}
        />
      ))}
      <path
        className={s.stars}
        d="m511 25 2 9 6 2-6 1-2 10-1-10-7-1 7-2Zm-111 31 2 6 6 1-6 1-2 8-1-8-6-1 6-1Zm247-12 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z"
      />
    </g>
  );
}
function Pines({ color, base }: { color: string; base: number }) {
  return (
    <g fill={color}>
      {[
        329, 355, 368, 376, 393, 416, 425, 436, 449, 460, 480, 490, 504, 517, 531, 544, 551, 564, 583, 595,
        609, 622, 636, 650, 663, 671, 690, 703, 714,
      ].map((x, i) => {
        const height = ((i * 11) % 26) + 29;
        const y = base - Math.abs(x - 543) * 0.2;
        return (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + height / 60 + ")"}
            d="M0-55-9-36-5-37-14-21-9-22-18-7-11-8-21 7H20L10-9 16-7 6-23 12-21 4-37 8-36Z"
          />
        );
      })}
      <path d={"M308 " + (base - 42) + "Q522 " + (base + 48) + " 730 " + (base - 41) + "V225H308Z"} />
    </g>
  );
}
function Water({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <g>
      <linearGradient id={id + "water"} x2="0" y2="1">
        <stop stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <path fill={"url(#" + id + "water)"} d="M189 114H720V210H189Z" />
      <path
        d="M215 125h142l-17 4zm97 29h103l-30 4zm204-38h111l-27 4zm31 34h127l-40 3zM260 178h150l-9 4zm326 3h105l-28 3Z"
        fill="#e8fcff"
        opacity=".39"
      />
      <g className={s.shimmer} fill="#ffe19b">
        <path d="M422 115h121l-68 4h-38zm29 7h61l-44 3zm-33 8h115l-55 4zm35 8h52l-19 3zm18 7h46l-25 4zm-38 9h54l-11 3zm18 11h44l-16 3zM425 179h86l-22 4z" />
        <path
          d="M421 187h46m27-11h18m-81-31h19m62-5h13m-73 12h39m-11 40h26"
          stroke="#fff4d3"
          strokeWidth="2"
        />
      </g>
    </g>
  );
}

function Beach({ id }: { id: string }) {
  return (
    <>
      <path d="M248 115l86-13 17 2 42-11 14 3 32 14 34 5Z" fill="#7142a6" />
      <path d="M594 114q49-12 82-30l33-6v39Z" fill="#782799" />
      <Water id={id} top="#c253ae" bottom="#372494" />
      <path d="M248 174q62-16 167 8 146 29 226-35l77-27v93H266Z" fill="#f2979b" />
      <path
        d="M393 178q45 4 92 9 83 1 153-41l80-26q-19 12-50 19-30 7-62 33l-24 5 5 3q-47 19-88 12-80-6-106-14Z"
        fill="#ffd3bc"
        className={s.surf}
      />
      <path d="M531 212q116-21 148-57l39-20v76Z" fill="#793691" />
      <path d="M358 211q32-29 76-28l74 29Zm280 1 37-30-11 16 24-14-4 12 37-37v56Z" fill="#33205d" />
    </>
  );
}

function City({ id }: { id: string }) {
  return (
    <>
      <Stars />
      <path d="M270 115l69-40 90 36 97-31 50 13 68-26 83 25v30Z" fill="#47438b" />
      <g fill="#241d59">
        {[
          320, 340, 358, 371, 385, 410, 432, 451, 463, 485, 505, 533, 560, 570, 592, 623, 640, 665, 677, 695,
          711,
        ].map((x, i) => {
          const h = i % 5 === 0 ? 52 : 14 + ((i * 17) % 30);
          return (
            <g key={x} transform={"translate(" + x + " " + (115 - h) + ")"}>
              <rect width={i % 5 === 0 ? 18 : 15} height={h} />
              <path d="M10 0V-7" stroke="#24205e" strokeWidth="2" />
              <path
                d="M3 6h4m2 0h2m-7 5h3m2 4h2"
                stroke={i % 2 === 0 ? "#ffbea7" : "#adc9ff"}
                strokeWidth="2"
              />
            </g>
          );
        })}
        <path d="M294 108h430v16H294ZM670 42h8v15h7v21h4v39h-31V67h6V55h6Z" />
        <path d="M674 42V29m-5 34h11m-15 12h14m-9 6h6m-7 4h6" stroke="#e1c1ff" strokeWidth="2" />
      </g>
      <Water id={id} top="#6158ad" bottom="#1c285c" />
      <path fill="#232455" d="M192 174Q335 123 442 161T730 144V225H192Z" />
      <Pines color="#0f1a43" base={215} />
    </>
  );
}
function PolarNight() {
  return (
    <>
      <Stars />
      <path d="M228 171 354 84l31 20 57-29 46 31 54-34 51 36 71-59 52 40v96Z" fill="#568bb2" />
      <path
        d="m397 98 45-23 34 23-26-7-8 5-6-9-10 7-4-4Zm195 10 72-59 48 37-27-9-15-14-4 9-6-4-24 21 3-9Z"
        fill="#b7f5ec"
      />
      <path d="M226 173 393 107l40 17 69-24 43 24 18-9 31 9 116-41v130H236Z" fill="#186683" />
      <path fill="#75e7de" d="m398 143 78-20 54 13 147-19 42-6v86H367Z" />
      <path d="M370 157q119-37 261-17l-102 5 12 8-51-2z" fill="#9dfff1" />
      <Pines color="#104964" base={192} />
      <Pines color="#0b324e" base={211} />
    </>
  );
}
function Cosmos({ id }: { id: string }) {
  return (
    <>
      <Stars />
      <radialGradient id={id + "earth"} cx=".35" cy="0" r=".97">
        <stop stopColor="#44c8fa" />
        <stop offset=".6" stopColor="#654cc0" />
        <stop offset="1" stopColor="#271259" />
      </radialGradient>
      <path
        d="M207 219Q471 32 732 171V220Z"
        fill={"url(#" + id + "earth)"}
        stroke="#b4f2ff"
        strokeWidth="5"
      />
      <path
        d="M257 212q122-76 208-70l-31 16 43-1 56-19-9-6 98 13-38 8-8-6-84 35-66-3-26 11 26 1-61 13Z"
        fill="#635ecf"
      />
      <path
        d="M355 179q120-53 233-33l-84 1-89 23 64-10-25 10-88 17Zm207-16q85 0 144 27l-57-9 24 9-83-17 37 2z"
        fill="#bbfaff"
        opacity=".75"
      />
      <g className={s.satellite} transform="translate(654 78)">
        <path d="m-21 2 48-13" stroke="#aeedff" strokeWidth="3" />
        <path
          d="m-34 2 23-6 3 12-23 6zm47-12 24-6 3 12-24 6Z"
          fill="#5c94e5"
          stroke="#addcff"
          strokeWidth="1.5"
        />
        <path d="m-9-8 16-4L12 4-4 9Z" fill="#fff8cc" />
        <path d="M-4-12q13-1 9-12Z" fill="#fff" />
      </g>
    </>
  );
}

function Highlands() {
  return (
    <>
      <circle cx="472" cy="77" r="41" fill="#fff5bc" />
      <path d="M234 127q91-95 200-46l34 16q49-6 69-27 80-5 120 37l70-28v110H234Z" fill="#6ab9aa" />
      <path d="M170 125Q310 58 453 117T753 47v180H170Z" fill="#26817a" />
      <path d="M75 182q217-43 380-68t277 51v60H75Z" fill="#9fdb66" />
      <path d="M190 181q140-17 276-62l-96 43 22-3 141-35 67 24q-109 1-194 53l-244 18Z" fill="#5ebb62" />
      <g stroke="#655957">
        <path d="M445 119l6-42h10l5 42Z" fill="#fff4d2" />
        <path d="m444 79 11-10 12 10Z" fill="#ce583c" />
        <path d="M454 119v-9h4v9" fill="#8c4b34" />
        <g className={s.mill} fill="#ffffed" stroke="#92684a" strokeWidth="1.4">
          {[0, 90, 180, 270].map((a) => (
            <path key={a} transform={"rotate(" + a + " 456 83)"} d="M456 83v-31h5v25h-5Z" />
          ))}
          <circle cx="456" cy="83" r="3" fill="#ff995d" />
        </g>
      </g>
      <path d="M472 124q63 5 9 19c-42 12 2 31 60 51l9 17h-47c-62-21-79-61-37-70q59-9 6-17Z" fill="#fff1ac" />
      <path d="M192 172q116-40 244 12c75 33 151-42 280-72v103H192Z" fill="#257852" />
      <Pines color="#164e49" base={224} />
      <g fill="#ffe791">
        {[350, 390, 404, 428, 454, 491, 504, 527, 643, 668, 690, 699].map((x) => (
          <circle key={x} cx={x} cy={154 + ((x * 7) % 40)} r={x % 2 ? 3 : 2} />
        ))}
      </g>
    </>
  );
}
function Mountain() {
  return (
    <>
      <circle cx="517" cy="65" r="48" fill="#ffbc67" />
      <path d="M195 154 391 83l109 56 163-91 47 23v158H195Z" fill="#b64965" />
      <path d="M266 191 474 70l15-1 188 121Z" fill="#763768" />
      <path d="m477 69-50 69 18-10-18 38 93 24 146-1L490 69Z" fill="#58295e" />
      <path d="m409 108 65-39 15-1 67 43-32-6 6 8-26-15 1 11-19-26-17 22 3-15-25 17 2-10Z" fill="#ffcfad" />
      <path d="M240 178q89-44 145-29l127 20 197-88v133H196Z" fill="#3d2858" />
      <Pines color="#271941" base={206} />
    </>
  );
}
function Ocean() {
  return (
    <>
      <path d="M165 94q138 11 209-2t148 5q70 7 201-5v130H170Z" fill="#45cbc8" />
      <path d="M171 113h539v115H171Z" fill="#207fbd" />
      <path d="M232 126q46-27 108-8l30 12q52 9 82-3t103 4q66 14 97-23 58-30 81-10v96H199Z" fill="#0e598e" />
      <g transform="translate(452 80)">
        <g className={s.sail}>
          <path d="M-33 23h75L23 35h-43Z" fill="#ae5149" />
          <path d="M0 20v-70" stroke="#633e4b" strokeWidth="2" />
          <path d="M-3-44-31 17H-3Z" fill="#e1ffff" />
          <path d="M3-46Q33-17 34 16H3Z" fill="#ffefb2" />
          <path d="m1-50 22 5-22 7Z" fill="#ef6252" />
        </g>
      </g>
      <g className={s.waves}>
        <path d="M140 201q68-88 126-53t134-8q41-25 109 2t104-7q67-62 127-6v97H140Z" fill="#1ab7c8" />
        <path
          d="M191 161q61-47 146 5l-61-2 6-5zm142 8q50-6 88-26t119 9l-77-10 19 5-44-1q-29 26-105 23Z"
          fill="#dbfeff"
        />
        <path d="M363 214q107-72 211-40 53 15 110-71 14 1 25-5l38 113Z" fill="#216eb0" />
        <path
          d="M595 167q27 3 57-38 38-58 99-29l-28 9q-4-12-32 3l7 2q-35 28-56 29l11-2q-20 19-58 26Z"
          fill="#e7ffff"
        />
      </g>
    </>
  );
}

function Reef() {
  return (
    <>
      <g fill="#97ffeb" opacity=".23" className={s.rays}>
        <path d="M498-50h42L418 196h-76Zm66 0h14L469 158h-26Zm113 0h67L563 204h-25Z" />
      </g>
      <path fill="#0d7296" d="M175 209q5-123 105-78t150 25c65-26 83 10 153 7q77-10 137-99v151H175Z" />
      <g fill="#ffd37a" className={s.fish}>
        {[
          [415, 73],
          [483, 109],
          [450, 91],
          [648, 66],
        ].map(([x, y]) => (
          <g key={x} transform={"translate(" + x + " " + y + ")"}>
            <path d="M0 0q12-13 27 0-14 13-27 0l-10 6v-12Z" />
            <circle cx="21" cy="-1" r="1.7" fill="#3a5074" />
          </g>
        ))}
      </g>
      <path d="M170 178q41-35 105-25t97 10q69-15 147 14t195-46v90H170Z" fill="#08486b" />
      <path
        d="m661 193-2-33q-18-7-19-26m19 31q27-16 24-38m-6 20q20 0 20-15M650 150l3-13m7 34q-24-2-30-13"
        stroke="#f78792"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </>
  );
}

// Return null for scenes with the original three cloud layers.
export function landscape(scene: Scene | "tutor", id: string) {
  switch (scene) {
    case "vocab":
      return <Beach id={id} />;
    case "adaptive":
      return <Cosmos id={id} />;
    case "history":
      return <City id={id} />;
    case "analysis":
      return <PolarNight />;
    case "learn":
      return <Highlands />;
    case "challenge":
      return <Mountain />;
    case "sets":
      return <Ocean />;
    case "profile":
      return <Reef />;
    default:
      return null;
  }
}
