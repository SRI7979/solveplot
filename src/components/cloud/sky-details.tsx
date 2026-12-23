import type { Scene } from "./section-skies";
import s from "./sky-details.module.css";

// Celestial shapes sit behind the drifting cloud banks.
export function SkyHorizon({ scene, id }: { scene: Scene; id: string }) {
  switch (scene) {
    case "vocab":
      return (
        <g className={s.sunset}>
          <defs>
            <linearGradient id={id + "miami"} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#fff593" />
              <stop offset=".5" stopColor="#ff9462" />
              <stop offset="1" stopColor="#ff3e9d" />
            </linearGradient>
            <clipPath id={id + "disc"}>
              <circle cx="484" cy="83" r="60" />
            </clipPath>
          </defs>
          <path
            clipPath={"url(#" + id + "disc)"}
            fill={"url(#" + id + "miami)"}
            d="M420 21h125v46H420zM420 70h125v9H420zM420 83h125v7H420zM420 95h125v6H420zM420 107h125v5H420zM420 118h125v4H420z"
          />
        </g>
      );
    case "history":
      return (
        <g className={s.moon}>
          <circle cx="471" cy="59" r="41" fill="#cfd5ff" opacity=".1" />
          <path fill="#fff6b9" d="M481 26a34 34 0 1 0 23 48 31 31 0 0 1-23-48" />
          <path fill="#fffad7" d="m498 37 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
        </g>
      );
    case "analysis":
      return (
        <g className={s.aurora}>
          <linearGradient id={id + "boreal"} x1="0" x2=".05" y1="0" y2="1">
            <stop stopColor="#835bff" stopOpacity="0" />
            <stop offset=".7" stopColor="#26ffdb" stopOpacity=".43" />
            <stop offset="1" stopColor="#b4ffbd" />
          </linearGradient>
          <path d="M215-26H810V49C636 95 621-16 492 65S344 27 215 110Z" fill={"url(#" + id + "boreal)"} />
          <path
            d="M180-28H835V26C686 36 682 85 567 57S468 32 422 85Q330 54 180 96Z"
            fill={"url(#" + id + "boreal)"}
            opacity=".64"
          />
          <path
            d="M298 93C368 49 396 45 439 68S534 48 556 36C491 103 470 95 418 70S316 94 298 93Z"
            fill="#70ffb5"
            fillOpacity=".48"
          />
        </g>
      );
    case "settings":
      return (
        <g className={s.prism}>
          {["#ff87a1", "#ffbd7f", "#ffe977", "#74e6c8", "#80d5ff"].map((color, i) => (
            <circle
              key={color}
              cx="532"
              cy="172"
              r={156 - i * 9}
              stroke={color}
              strokeWidth="9"
              opacity=".78"
            />
          ))}
        </g>
      );
    case "adaptive":
      return (
        <g className={s.orbit}>
          <circle cx="472" cy="61" r="32" fill="#ffe3ae" />
          <path d="M441 53q26 17 58-9l4 13q-22 21-61 10Z" fill="#ffaa91" />
          <ellipse
            cx="472"
            cy="61"
            rx="60"
            ry="11"
            transform="rotate(-17 472 61)"
            stroke="#fff1de"
            strokeWidth="4"
          />
          <circle cx="539" cy="32" r="7" fill="#fff4ab" />
        </g>
      );
    case "tests":
    case "tricks":
    case "celebrate":
      return (
        <g className={s.sun}>
          <circle cx="476" cy="94" r="81" fill="#fffed8" opacity=".13" />
          <circle cx="476" cy="94" r="61" fill="#fffed8" opacity=".28" />
          <circle cx="476" cy="94" r="49" fill="#fffbd8" />
        </g>
      );
    default:
      return null;
  }
}

function Glider() {
  return (
    <g strokeLinejoin="round">
      <path d="M-37 0 28-12-16 7Z" fill="#fff" />
      <path d="m-16 7 44-19-42 30Z" fill="#89aed6" />
      <path d="m-14 18 4-9 38-21Z" fill="#336696" />
      <path d="m-10 9 38-21-18 33Z" fill="#ecfaff" />
    </g>
  );
}
const dots = [
  [387, 75],
  [454, 103],
  [490, 38],
  [630, 131],
  [695, 79],
  [505, 173],
  [651, 34],
  [413, 150],
  [566, 46],
  [676, 177],
];
const inks = ["#ffffee", "#ffda74", "#ff8b9b", "#83f7de"];

// Floating accents in front of the clouds. The edges stay clear of the buddy.
export function SkyDetails({ scene }: { scene: Scene }) {
  switch (scene) {
    case "rush":
      return (
        <g className={s.bolt} strokeLinecap="round" strokeLinejoin="round">
          <path
            d="m474 18-29 51 21-5-23 56 48-73-23 6 17-35Z"
            fill="#fff9c9"
            stroke="#ffd450"
            strokeWidth="3"
          />
          <path d="m676 112-15 29 13-5-11 25 24-37-14 6 10-18Z" fill="#fffde1" />
          <path
            d="m432 62-35 9m32 2-70 19m109-11 31-7m-78 15-29 8"
            stroke="white"
            strokeOpacity=".7"
            strokeWidth="2"
          />
        </g>
      );
    case "mistakes":
      return (
        <g stroke="#dff7ff" strokeWidth="2.2" strokeLinecap="round">
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={"M" + (340 + i * 33) + " -55l-128 328"}
              strokeDasharray="12 32"
              opacity={i % 2 ? 0.8 : 0.47}
              className={s.rain}
              style={{ animationDelay: -(i * 0.17) + "s" }}
            />
          ))}
        </g>
      );
    case "bank":
      return (
        <g className={s.flight}>
          <path
            d="M267 120C349 111 405 82 399 56S348 61 384 78Q404 88 457 64"
            stroke="#fff"
            strokeDasharray="5 6"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g transform="translate(484 59) rotate(-9)">
            <Glider />
          </g>
          <g transform="translate(671 136) scale(.55) rotate(-12)">
            <Glider />
          </g>
        </g>
      );
    case "tests":
      return (
        <g className={s.jet} fill="#fff8e6">
          <path d="M280 132 483 55l-204 82ZM296 136l177-73-166 72Z" opacity=".8" />
          <path d="m480 41 7 10 13-6-18-10 6-3 25 6q15-8 20-3t-19 13l-14 21-7 2 7-18-16 5-9-15z" />
        </g>
      );
    case "vocab":
      return (
        <g fill="#392063" className={s.palms}>
          <path d="M693 233Q643 181 665 89q-7 75 50 131Z" />
          <path d="M665 93q-30-13-53 17 10-35 42-27-26-23-44-10 18-25 48-2-12-27-36-28 33-10 44 30 4-31 32-39-18 17-21 42 29-28 55 1-20-8-45 9 26-1 26 34-11-25-39-24 21 14 14 39-3-20-23-42z" />
        </g>
      );
    case "history":
      return (
        <g className={s.comet}>
          <path d="m625 9-138 67 80-43z" fill="#baf9ff" />
          <circle cx="489" cy="75" r="3.5" fill="white" />
        </g>
      );
    case "challenge":
      return (
        <g fill="#843163" opacity=".82" className={s.flock}>
          <path d="M438 53q12-7 24 3 3-16 23-16-17 5-21 23-12-11-26-10Zm43 19q8-7 15 0 4-11 15-9-11 3-13 15-9-9-17-6Zm-79-35q7-2 17 3 3-9 11-9l-10 14Z" />
        </g>
      );

    case "sets":
      return (
        <g className={s.gust} fill="none" stroke="#fff" opacity=".79" strokeWidth="3" strokeLinecap="round">
          <path d="M339 94q82-5 128-26c47-21-5-49-9-25-1 7 6 9 11 3M356 109q38-2 72-11c28-7 18 22 5 14M618 157q57 0 64-22c4-14-20-13-15-1" />
        </g>
      );
    case "solve":
      return (
        <g className={s.plot}>
          <path d="M363 135Q476-54 558 80T722 34" stroke="#f6faff" strokeWidth="2.6" strokeDasharray="6 4" />
          <g fill="#ffda70" stroke="white" strokeWidth="2">
            <circle cx="449" cy="40" r="6" />
            <circle cx="681" cy="123" r="5" />
          </g>
        </g>
      );
    case "tricks":
    case "learn":
    case "sheets":
    case "cards":
    case "profile":
    case "celebrate":
      return (
        <g>
          {dots.map(([x, y], i) => (
            <g key={x} transform={"translate(" + x + " " + y + ") scale(" + ((i % 3) * 0.22 + 0.62) + ")"}>
              <g className={s[scene]} style={{ animationDelay: -(i * 1.75) + "s" }}>
                {scene === "learn" ? (
                  <g>
                    <path d="M-17 7Q-19-11 14-11 13 15-17 7" fill={i % 2 ? "#a8f477" : "#318e76"} />
                    <path d="M-17 7 8-7" stroke="#efffcc" strokeWidth="2" />
                  </g>
                ) : scene === "sheets" ? (
                  <g transform="rotate(19)">
                    <path d="M-9-13H6l6 6v20H-9Z" fill="#fffcf4" />
                    <path d="M-5-4h11m-11 5h9m-9 5h11" stroke="#a27eba" strokeWidth="2" />
                  </g>
                ) : scene === "cards" ? (
                  <rect
                    width="23"
                    height="14"
                    rx="3"
                    fill={inks[i % 4]}
                    stroke="white"
                    strokeWidth="2"
                    transform="rotate(-20)"
                  />
                ) : scene === "profile" ? (
                  <g>
                    <circle r="16" fill="white" fillOpacity=".15" stroke="#d9fafe" strokeWidth="1.5" />
                    <path d="M-10-5q2-5 8-6" stroke="white" strokeLinecap="round" strokeWidth="3" />
                  </g>
                ) : scene === "tricks" ? (
                  <path d="M0-14 4-4 13 0 4 4 0 14-4 4-13 0-4-4Z" fill="#fff8b4" stroke="#fff" />
                ) : (
                  <path d="M-4-9H4V9H-4Z" fill={inks[i % 4]} />
                )}
              </g>
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}
