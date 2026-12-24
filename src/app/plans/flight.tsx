import { StudyBuddy } from "@/components/study/study-buddy";
import s from "./plans.module.css";
export function Flight() {
  return (
    <div className={s.flight} aria-hidden="true">
      <svg viewBox="0 0 310 154" fill="none">
        <defs>
          <linearGradient id="jet" x1="0" x2="1">
            <stop stopColor="#a56eff" stopOpacity="0" />
            <stop offset=".7" stopColor="#ff759d" />
            <stop offset="1" stopColor="#ffc764" />
          </linearGradient>
        </defs>
        <path fill="url(#jet)" d="M0 152Q78 147 166 44L213 106Q96 161 0 152Z" />
        <path fill="#ffe88c" d="M55 146Q119 129 170 74L182 88Q129 128 55 146Z" />
        <path fill="#ff496d" d="M89 113Q127 70 170 61L180 96Q143 73 89 113Z" />
        {[
          [89, 50, 10],
          [260, 75, 12],
          [132, 19, 5],
          [225, 123, 6],
          [55, 105, 4],
          [278, 26, 4],
        ].map(([x, y, r]) => (
          <path
            key={x}
            transform={`translate(${x} ${y}) scale(${r})`}
            fill={x % 2 ? "#ffd86b" : "#ffcbf5"}
            d="M0-1.4Q.12-.13 1 0Q.12.13 0 1.4Q-.12.13-1 0Q-.12-.13 0-1.4"
          />
        ))}
      </svg>
      <StudyBuddy pose="flight" className={s.fly} />
    </div>
  );
}
