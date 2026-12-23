import type { ReactNode } from "react";
import StudySky from "../cloud/study-sky";
import { skies, type Scene } from "../cloud/section-skies";
import s from "./study-buddy.module.css";

type Pose = Scene | "tip" | "flight";
const poses: Record<Pose, { tilt: number; gaze: [number, number]; prop: ReactNode }> = {
  flight: {
    tilt: 14, gaze: [2,-2],
    prop: <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M13 65Q-1 61 2 72Q6 80 18 74M84 34Q96 12 101 26Q103 35 88 45" fill="#97d9ff" stroke="#f2faff" strokeWidth="2"/>
      <path d="M19 79Q50 93 80 77L75 87Q46 101 19 86Z" fill="#ff526a" stroke="#bd3652" strokeWidth="2"/>
      <path d="M54 82l4 5 7-2-4 6 2 6-7-3-5 4 1-7-5-4 7-1Z" fill="#ffe165"/>
    </g>,
  },
  learn: {
    tilt: -6,
    gaze: [-2, 1],
    prop: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path fill="#1c4265" stroke="#102f4b" strokeWidth="2" d="m13 14 35-12 36 12-36 12Z" />
        <path d="M26 19v9q21-6 45-1V18l-23 8Z" fill="#22547a" />
        <path d="m48 13 30 2v15" stroke="#ffcf52" strokeWidth="2.4" />
        <path d="M74 37q4-23 9 0Z" fill="#ffd966" stroke="#e59f23" />
        <circle cx="48" cy="13" r="3" fill="#ffdc73" />
        <path d="M11 66q-18-4-8-18 8-4 9 7" stroke="#458ac2" strokeWidth="2" fill="#96dcff" />
      </g>
    ),
  },
  vocab: {
    tilt: 9,
    gaze: [0, 0],
    prop: (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 54Q0-3 49 5q45 5 40 51" stroke="#243356" strokeWidth="7" />
        <path d="M6 37Q12-7 57 5" stroke="#ffd1ed" strokeWidth="3" />
        {[2, 80].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="37"
              width="15"
              height="30"
              rx="7"
              fill="#273558"
              stroke="#21365a"
              strokeWidth="2"
            />
            <rect x={x + 2} y="40" width="11" height="21" rx="5" fill="#ff82b9" />
          </g>
        ))}
        <path d="M85 21V6l12-2v11" stroke="#fff3c5" strokeWidth="3" />
        <ellipse cx="82" cy="21" rx="5" ry="4" fill="#fff3c5" />
        <ellipse cx="94" cy="15" rx="5" ry="4" fill="#fff3c5" />
      </g>
    ),
  },
  profile: {
    tilt: -8,
    gaze: [1, 2],
    prop: (
      <g transform="rotate(8 52 80)" stroke="#164266" strokeWidth="2" strokeLinejoin="round">
        <path d="M15 67q31 20 63-3" strokeWidth="3" />
        <path d="M28 71h10l3-5h13l4 5h10v24H28Z" fill="#faf0d9" />
        <path d="M28 78h40v11H28Z" fill="#3c5670" />
        <circle cx="48" cy="83" r="11" fill="#76bbdb" />
        <circle cx="48" cy="83" r="7" fill="#203956" />
        <circle cx="45" cy="80" r="2.5" fill="#fff" stroke="none" />
        <path d="M19 78q2-7 12-5 5 5-1 10-9 4-11-5zm59 3q-2-7-12-5-6 4 1 10 9 3 11-5z" fill="#97d9ff" />
        <path d="M76 58l3 8 8 2-8 2-3 8-3-8-8-2 8-2Z" fill="white" stroke="none" />
      </g>
    ),
  },
  planner: {
    tilt: 4,
    gaze: [-3, 2],
    prop: (
      <g transform="rotate(-13 23 75)" stroke="#1a4a6f" strokeWidth="2.2" strokeLinecap="round">
        <rect x="2" y="61" width="40" height="32" rx="6" fill="#fff8ec" />
        <path d="M2 72v-5q0-6 6-6h28q6 0 6 6v5Z" fill="#ff7267" />
        <path d="M12 58v7m20-7v7M10 79h1m6 0h1m-8 6h1m6 0h1" />
        <path d="m24 82 4 4 7-9" stroke="#13956b" strokeWidth="3" />
        <ellipse cx="40" cy="84" rx="5" ry="6" fill="#97d9ff" />
      </g>
    ),
  },
  tricks: {
    tilt: -10,
    gaze: [3, -2],
    prop: (
      <g strokeLinejoin="round">
        <path d="m8 13 32-9 3 19-26 8Z" fill="#362d63" stroke="#26224b" strokeWidth="2" />
        <path d="M16 24l26-7" stroke="#fc727d" strokeWidth="5" />
        <path d="M9 32l43-13" stroke="#413a74" strokeWidth="6" strokeLinecap="round" />
        <path d="m76 83 13-39" stroke="#232947" strokeWidth="7" strokeLinecap="round" />
        <path d="m87 50 4-13" stroke="white" strokeWidth="7" />
        <path
          d="m92 18 3 10 8 3-9 2-4 10-2-10-10-4 10-2Z"
          fill="#ffde6f"
          stroke="#f4ac39"
          strokeWidth="1.2"
        />
        <circle cx="79" cy="75" r="6" stroke="#184766" fill="#95dcfc" strokeWidth="2" />
      </g>
    ),
  },
  rush: {
    tilt: -7,
    gaze: [2, -1],
    prop: (
      <path
        fill="#ffda70"
        stroke="#e59c2f"
        strokeLinejoin="round"
        strokeWidth="1.4"
        d="M83 3h14L87 16h11L76 39l5-16H70Z"
      />
    ),
  },
  history: {
    tilt: 11,
    gaze: [-3, 3],
    prop: (
      <g transform="rotate(-9 22 72)" strokeWidth="2.3" stroke="#284570" strokeLinecap="round">
        <path d="M10 83 5 90m29-7 4 8" strokeWidth="4.5" />
        <circle cx="21" cy="72" r="17" fill="#ffce61" />
        <circle cx="21" cy="72" r="13" fill="#fffce9" />
        <path d="M21 61v11l7 3" />
        <path d="M1 62q-2-13 11-11Zm29-11q13-1 11 11Z" fill="#ffb84c" />
      </g>
    ),
  },
  settings: {
    tilt: -3,
    gaze: [2, 3],
    prop: (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M58 77c16-17 45-8 37 7-4 8-13-4-15 6-3 12-32 5-22-13Z"
          fill="#ffdea6"
          stroke="#865b40"
          strokeWidth="2"
        />
        {["var(--accent-text,#007ed6)", "#d54d77", "#1da47a", "#8467c2"].map((fill, i) => (
          <circle key={fill} cx={[66, 75, 86, 65][i]} cy={[80, 74, 76, 89][i]} r="3.7" fill={fill} />
        ))}
        <path d="M17 85 9 53" stroke="#a76632" strokeWidth="6" />
        <path d="M10 60 7 49" stroke="#dadff3" strokeWidth="7" />
        <path d="M7 53Q-4 49 6 32q15 15 1 21Z" fill="#f87b9a" stroke="#943051" strokeWidth="1.3" />
        <circle cx="14" cy="72" r="6" stroke="#184766" fill="#95dcfc" strokeWidth="2" />
        <path d="M25 22q5-6 11 1l-2 5Z" fill="#57b0e4" />
      </g>
    ),
  },
  mistakes: {
    tilt: -5,
    gaze: [3, -3],
    prop: (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="m83 10 5 63q-1 10-8 7" stroke="#264569" strokeWidth="3.5" />
        <path
          d="M40 32Q47 2 73 3q23 2 31 23-12-6-20 3-10-6-21 2-13-6-23 1Z"
          fill="#ffd052"
          stroke="#bd7f25"
          strokeWidth="2"
        />
        <path d="M63 29Q60 12 73 4q13 7 11 24-11-6-21 1Z" fill="#fff1a7" />
        <ellipse cx="86" cy="68" rx="7" ry="6" stroke="#184766" fill="#95dcfc" strokeWidth="2" />
      </g>
    ),
  },
  cards: {
    tilt: 7,
    gaze: [-2, 3],
    prop: (
      <g strokeWidth="1.8" stroke="#1f5474" strokeLinejoin="round">
        {["#ffcb57", "#fc97ac", "#fffdf8"].map((fill, i) => (
          <g key={fill} transform={"rotate(" + (i * 29 - 24) + " 34 92)"}>
            <rect x="14" y="63" width="25" height="31" rx="4" fill={fill} />
            <path d="M21 71h11m-11 6h7" strokeOpacity=".5" />
          </g>
        ))}
        <ellipse cx="27" cy="89" rx="7" ry="5" fill="#97dbff" />
      </g>
    ),
  },
  sheets: {
    tilt: -2,
    gaze: [3, 2],
    prop: (
      <g transform="rotate(11 79 70)" strokeWidth="2" stroke="#3f4576" strokeLinejoin="round">
        <path d="M66 52h23l9 9v30H66Z" fill="#fffef4" />
        <path d="M88 52v10h10" fill="#c7b4f1" />
        <path d="m71 66 3 3 5-7" stroke="#18a374" />
        <path d="M71 74h21m-21 5h17m-17 5h10" stroke="#9c87d2" />
        <ellipse cx="67" cy="80" rx="6" ry="5" fill="#8bd4fe" />
      </g>
    ),
  },
  sets: {
    tilt: -12,
    gaze: [-2, -3],
    prop: (
      <g stroke="#215379" strokeWidth="2" strokeLinejoin="round" transform="rotate(-7 44 15)">
        <path d="M20 24q2-12 19-12t21 12Z" fill="#ffd26a" />
        <path d="M40 12V5" strokeWidth="4" />
        <path d="M40 6C30-2 15-2 11 5 8 17 35 9 40 6 52 0 68-3 69 6 66 14 52 11 40 6Z" fill="#ff7565" />
        <circle cx="40" cy="6" r="4.3" fill="#ffdb57" />
      </g>
    ),
  },
  challenge: {
    tilt: 6,
    gaze: [-2, -2],
    prop: (
      <g transform="rotate(-16 23 13)" strokeLinejoin="round">
        <path d="M6 5l12 7L26 2l7 11 12-6-6 15H10z" fill="#ffcf5a" stroke="#ec9b23" strokeWidth="2" />
        <path d="M13 18h23" stroke="#ffe7a3" strokeWidth="2.5" />
        <circle cx="25" cy="14" r="3" fill="#f77c51" />
      </g>
    ),
  },
  solve: {
    tilt: -6,
    gaze: [-3, 2],
    prop: (
      <g stroke="#224965" strokeWidth="2" transform="rotate(-12 19 72)">
        <rect x="3" y="54" width="30" height="40" rx="6" fill="#325786" />
        <rect x="7" y="58" width="22" height="10" rx="2" fill="#baf5d2" />
        <path
          d="M10 75h4m5 0h1m-10 6h4m5 0h1m-10 6h4m5 0h1"
          stroke="white"
          strokeLinecap="round"
          strokeWidth="3"
        />
        <path d="M26 82v5m0-12v1" stroke="#ffcb67" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="33" cy="82" rx="6" ry="5" fill="#97dbff" />
      </g>
    ),
  },
  adaptive: {
    tilt: -4,
    gaze: [3, 1],
    prop: (
      <g strokeWidth="2">
        <path d="M71 38V16m0 11 10-10m-10 10L61 17" stroke="#135886" strokeWidth="4" strokeLinecap="round" />
        <rect x="57" y="9" width="10" height="10" rx="4" fill="#9064db" stroke="#e0cdff" />
        <rect x="77" y="9" width="10" height="10" rx="4" fill="#168861" stroke="#bafce5" />
      </g>
    ),
  },
  tip: {
    tilt: -4,
    gaze: [3, -2],
    prop: (
      <g strokeLinecap="round">
        <path
          d="M78 28c0-6-6-6-6-13a11 11 0 1 1 22 0c0 7-6 7-6 13z"
          fill="#ffdc61"
          stroke="#d69424"
          strokeWidth="1.8"
        />
        <path d="M79 32h8m-6 4h4" stroke="#285979" strokeWidth="3.3" />
        <path d="m80 15 3 4 3-4m-3 4v7" stroke="#fff8df" strokeWidth="2.6" />
      </g>
    ),
  },
  celebrate: {
    tilt: -9,
    gaze: [1, -1],
    prop: (
      <g fill="#ffda67">
        <path
          d="m80 1 5 10 12 2-9 8 2 12-10-6-11 6 2-12-8-8 12-2z"
          stroke="#f5a943"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="m9 10 2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
        <circle cx="94" cy="46" r="3.5" fill="#70ebc7" />
        <circle cx="20" cy="5" r="3" fill="#dc97fa" />
      </g>
    ),
  },
  bank: {
    tilt: 2,
    gaze: [0, 3],
    prop: (
      <g strokeLinejoin="round" strokeWidth="2" stroke="#164770">
        <path d="M16 69q14-3 32 5 13-8 33-6l-2 21q-15-1-31 6-14-6-31-5z" fill="#7983e9" />
        <path d="M20 66q14-1 28 7 12-8 29-7v18q-13 0-29 7-13-6-28-5z" fill="#fff" />
        <path d="M48 74v16" />
        <path d="m27 73 14 3m-14 2 12 3m17-5 14-4m-14 9 13-4" stroke="#a7bdcf" />
      </g>
    ),
  },
  analysis: {
    tilt: 5,
    gaze: [2, 1],
    prop: (
      <g transform="rotate(20 75 68)" stroke="#143f62" strokeLinecap="round">
        <path d="m79 75 13 10" strokeWidth="8" />
        <circle cx="69" cy="66" r="14" strokeWidth="4" fill="#b8f4ff" fillOpacity=".8" />
        <path d="M62 64q1-5 7-5" stroke="white" strokeWidth="3" />
      </g>
    ),
  },
  tests: {
    tilt: -4,
    gaze: [2, 0],
    prop: (
      <g transform="rotate(25 83 61)" strokeLinejoin="round">
        <path d="M78 41h10v39l-5 11-5-11z" fill="#ffcf62" stroke="#a46c23" strokeWidth="1.5" />
        <path d="M78 45h10v7H78" fill="#ff988a" />
        <path d="m79 80 4 9 4-9z" fill="#fff2d6" />
        <path d="m81 86 2 5 2-5" fill="#133858" />
      </g>
    ),
  },
};

export function StudyBuddy({ pose = "tip", className = "" }: { pose?: Pose; className?: string }) {
  const {
    tilt,
    gaze: [x, y],
    prop,
  } = poses[pose];
  return (
    <svg
      className={s.buddy + " " + className}
      viewBox="0 0 102 98"
      aria-hidden="true"
      fill="none"
      width="60"
      data-pose={pose}
    >
      <g transform={`rotate(${tilt} 50 50)`}>
        <rect x="7" y="8" width="82" height="82" rx="26" fill="#54afe7" stroke="#f2faff" strokeWidth="2.5" />
        <rect x="7" y="8" width="82" height="77" rx="26" fill="#97d9ff" />
        <path
          d="M26 54C37 54 37 27 48 27S59 54 70 54M24 40H72"
          stroke="#13426a"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <g stroke="#103a59" strokeWidth="3.4" strokeLinecap="round">
          <path d="M43 53Q48 49 53 53M20 51H25M71 51H76" />
          <circle cx="34" cy="53" r="10" fill="#f7fdff" />
          <circle cx="62" cy="53" r="10" fill="#f7fdff" />
          <path
            d={pose === "celebrate" ? "M40 67Q48 83 56 67Z" : "M43 68Q48 74 54 68"}
            fill={pose === "celebrate" ? "#103a59" : "none"}
          />
        </g>
        <g className={s.eyes} fill="#103a59">
          {pose === "celebrate" || pose === "vocab" ? (
            <path
              d="M30 54q4-7 8 0m20 0q4-7 8 0"
              stroke="#103a59"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <>
              <ellipse cx={34 + x} cy={53 + y} rx="2.7" ry="4" />
              {pose === "profile" || pose === "tricks" ? (
                <path d="m67 50-8 3 8 3" fill="none" stroke="#103a59" strokeLinecap="round" strokeWidth="3" />
              ) : (
                <ellipse cx={62 + x} cy={53 + y} rx="2.7" ry="4" />
              )}
            </>
          )}
        </g>
      </g>
      <g className={s.prop}>{prop}</g>
    </svg>
  );
}

export function StudyIntro({
  pose,
  title,
  children,
  heading: Heading = "h2",
  titleId,
  actions,
}: {
  pose: Scene;
  title: string;
  children?: ReactNode;
  heading?: "h1" | "h2";
  titleId?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={s.intro} style={skies[pose]}>
      <StudySky scene={pose} />
      <div className={s.copy}>
        <Heading id={titleId}>{title}</Heading>
        {children && <p>{children}</p>}
        {actions}
      </div>
      <StudyBuddy pose={pose} />
    </section>
  );
}
