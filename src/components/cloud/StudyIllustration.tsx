import { Bookmark, CalendarDays, ChartNoAxesCombined, Check, GraduationCap, ListChecks, PenLine, LockKeyhole, Sigma, Timer, UserRound } from "lucide-react";
import styles from "./study-illustration.module.css";

type Subject = "english" | "bank" | "learn" | "tests" | "tricks" | "planner" | "progress" | "profile";

function AnswerSheet({ timed }: { timed: boolean }) {
  return (
    <svg viewBox="0 0 200 140" fill="none">
      {timed ? (
        <>
          <rect x="19" y="16" width="68" height="9" rx="4" fill="#464c68" />
          <rect x="139" y="13" width="42" height="16" rx="8" fill="#dbecff" />
          {[0, 1, 2, 3].map((row) => (
            <g key={row} transform={`translate(0,${row * 24})`}>
              <path d="M21 47h25" stroke="#cbd2e2" strokeWidth="6" strokeLinecap="round" />
              {[0, 1, 2, 3].map((col) => (
                <circle key={col} cx={73 + col * 33} cy="47" r="7" stroke="#bdc9e0" strokeWidth="1.75"
                  fill={[1, 3, 0, 2][row] === col ? "#675be6" : "#fff"} />
              ))}
            </g>
          ))}
        </>
      ) : (
        <>
          <text x="100" y="35" fill="#222c45" fontFamily="Georgia, serif" fontSize="23" textAnchor="middle">2𝑥 + 3 = 11</text>
          {["2", "4", "7"].map((value, index) => (
            <g key={value} transform={`translate(23,${47 + index * 28})`}>
              <rect width="154" height="23" rx="7" fill={index === 1 ? "#e2f9f3" : "white"}
                stroke={index === 1 ? "#31b997" : "#dde2eb"} strokeWidth="1.5" />
              <circle cx="13" cy="11.5" r="6" stroke={index === 1 ? "#199974" : "#b4bed2"}
                fill={index === 1 ? "#199974" : "#fff"} />
              <text x="31" y="16.5" fontSize="14" fill="#323d55">{value}</text>
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

function Book({reading=false}:{reading?:boolean}) {
  return (
    <svg viewBox="0 0 214 144" fill="none" strokeLinejoin="round">
      <path d="M4 18Q54 3 107 24Q158 4 210 18V137Q158 125 107 142Q54 125 4 137Z" fill="#91b7ff" stroke="#6681e3" strokeWidth="5" />
      <path d="M10 10Q57 -6 107 16Q156 -5 204 10V127Q151 113 107 135Q59 113 10 127Z" fill="#fff" />
      <path d="M107 16V135Q59 113 10 127V10Q57 -6 107 16" fill="#f0f5ff" />
      <path d="M107 16V134" stroke="#d1d9f3" strokeWidth="2" />
      <path d="M26 29Q50 23 82 31" stroke="#7570dc" strokeLinecap="round" strokeWidth="7" />
      <path d="M26 47Q53 42 90 51M26 61Q53 56 90 65M26 75Q53 70 74 76M122 98Q155 88 182 94M122 111Q142 104 165 105" stroke="#c8d1e8" strokeLinecap="round" strokeWidth="4" />
      {reading ? <>
        <text x="130" y="59" fontFamily="Georgia, serif" fontSize="40" fill="#5647aa">Aa</text>
        <path d="M122 75Q150 66 182 70" stroke="#b6a7f2" strokeLinecap="round" strokeWidth="5"/>
      </>:<>
      <path d="M119 55H191M153 19V83" stroke="#9daaca" strokeWidth="2" />
      <path d="M123 24Q153 126 183 24" stroke="#2785ed" strokeLinecap="round" strokeWidth="4" />
      <circle cx="153" cy="75" r="4" fill="#ff9273" />
      </>}
      <path d="M71 118L85 120V143L78 136L71 141Z" fill="#ff8562" />
    </svg>
  );
}

const themes = {
  bank: { icon: ListChecks, label: "x = 4" },
  english: { icon: PenLine, label: "Evidence" },
  learn: { icon: GraduationCap, label: "y = x² − 1" },
  tests: { icon: Timer, label: "35 min" },
  tricks: { icon: Bookmark, label: "Saved" },
  planner: { icon: CalendarDays, label: "Test day" },
  progress: { icon: ChartNoAxesCombined, label: "This week" },
  profile: { icon: LockKeyhole, label: "Account" },
};

export default function StudyIllustration({ subject }: { subject: Subject }) {
  const { icon: Icon, label } = themes[subject];
  return (
    <div className={styles.scene} data-subject={subject} aria-hidden>
      {subject !== "learn" && subject !== "english" && <div className={styles.back} />}
      <div className={styles.paper}>
        {(subject === "learn" || subject === "english") && <Book reading={subject === "english"}/>}
        {(subject === "bank" || subject === "tests") && <AnswerSheet timed={subject === "tests"} />}
        {subject === "planner" && (
          <svg viewBox="0 0 200 140" fill="none">
            <path d="M0 18Q0 0 18 0H182Q200 0 200 18V34H0Z" fill="#349dd5" />
            {[37, 162].map((x) => (
              <path key={x} d={`M${x} -7v24`} stroke="#184b85" strokeWidth="9" strokeLinecap="round" />
            ))}
            {Array.from({ length: 21 }, (_, i) => (
              <rect key={i} x={13 + (i % 7) * 26} y={45 + Math.floor(i / 7) * 29} width="17" height="16"
                rx="4" fill={[2, 4, 8, 11, 14, 16].includes(i) ? "#93ccff" : "#d8e1f6"} />
            ))}
            <circle cx="151.5" cy="82" r="15" fill="#ff8762" />
            <path d="m144 82 5 5 10-11" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {subject === "tricks" && (
          <>
            <div className={styles.noteTitle}><Sigma /> Difference of squares</div>
            <div className={styles.formula}>a² − b²</div>
            <div className={styles.formula}>= (a + b)(a − b)</div>
          </>
        )}
        {subject === "progress" && (
          <svg viewBox="0 0 200 140" fill="none">
            <path d="M19 33H181M19 61H181M19 89H181M19 117H181" stroke="#e1e7f7" strokeWidth="2" />
            {[44, 68, 48, 88, 56, 81, 97].map((height, index) => (
              <rect key={index} x={20 + 24 * index} y={116 - height} width="15" height={height} rx="4"
                fill={index === 6 ? "#38c6a6" : "#8079ec"} />
            ))}
          </svg>
        )}
        {subject === "profile" && <div className={styles.portrait}><UserRound /><i /><i /></div>}
      </div>
      <span className={styles.badge}><Icon strokeWidth={2.2} /></span>
      <span className={styles.caption}>
        {subject === "tests" ? <Timer /> : subject === "progress" ? <CalendarDays /> : <Check />}
        {label}
      </span>
    </div>
  );
}
