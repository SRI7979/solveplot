import { useId } from "react";

const drawings = {
  lessons: (
    <>
      <path d="M4 13l19 5 21-5v25l-20 6-20-6Z" fill="#775ce4" />
      <path d="M7 9q10 0 17 6 7-6 17-6v25q-10 0-17 6-7-6-17-6Z" />
      <path d="M24 15q7-6 17-6v25q-10 0-17 6Z" fill="#fff1fc" />
      <path d="M12 18l7 3m-7 4 7 3" stroke="white" strokeWidth="2.6" />
      <g transform="rotate(30 35 16)">
        <path d="M31 3h8v21l-4 6-4-6Z" fill="#ffbe53" />
        <path d="M31 3h8v5h-8" fill="#ff649f" />
        <path d="M31 24h8l-4 6" fill="#714898" />
      </g>
    </>
  ),
  progress: (
    <>
      <path d="M4 30h10v13H4zm15-8h10v21H19zm15-10h10v31H34z" />
      <path
        fill="none"
        d="M7 22L23 13l9 1L42 4m-8 0h8v7"
        stroke="white"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="22" r="4" fill="#fff" />
    </>
  ),
  tutor: (
    <>
      <path d="M21 3Q24 21 41 24 24 27 21 46 18 27 1 24 18 21 21 3" />
      <path d="M38 0q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9M39 32l2 5 5 2-5 2-2 5-2-5-5-2 5-2" fill="#fff" />
    </>
  ),
  plus: (
    <>
      <path d="M2 18 12 6h24l10 12-22 26Z" />
      <path d="M2 18h44L36 6H12Z" fill="#c1faff" />
      <path d="M14 18 24 6l10 12-10 26Z" fill="#fff" opacity=".46" />
      <path d="M14 18h20L24 6Z" fill="#52c3ff" />
    </>
  ),
  monthly: (
    <>
      <path d="M3 12l12 10L24 6l9 16 12-10-5 26q-16 6-32 0Z" />
      <path d="M7 33q17 5 34 0" stroke="#fff0b5" strokeWidth="3" />
      <path d="M24 17l5 7-5 6-5-6Z" fill="white" />
      {[4, 24, 44].map((x) => (
        <circle key={x} cx={x} cy={x === 24 ? 6 : 12} r="3.4" fill="#ffe88b" />
      ))}
    </>
  ),
  sat: (
    <g transform="rotate(-14 24 24)">
      <path d="M2 10h44v10a5 5 0 0 0 0 10v9H2v-9a5 5 0 0 0 0-10Z" />
      <path d="M33 11v28" stroke="#18677a" strokeDasharray="3 3" strokeWidth="2" />
      <path d="M18 14l3 7 8 1-6 5 2 7-7-4-7 4 2-7-6-5 8-1Z" fill="white" />
    </g>
  ),
};
export function Art({ kind, emerald }: { kind: keyof typeof drawings; emerald?: boolean }) {
  const id = useId();
  const tones = {
    lessons: ["#86baff", "#f897ef"],
    progress: ["#908aff", "#ff91cb", "#ffd26d"],
    tutor: ["#8e80ff", "#ff87d5", "#ffca70"],
    plus: ["#429fff", "#7cfbff"],
    monthly: ["#f68464", "#ffdb63"],
    sat: ["#15b6ab", "#78ffca"],
  }[kind];
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="38" fill="none" style={{ color: tones[0] }}>
      <defs>
        <linearGradient id={id} x2="1" y2="0">
          {tones.map((tone, i) => (
            <stop key={tone} offset={i / (tones.length - 1)} stopColor={tone} />
          ))}
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`}>{drawings[kind]}</g>
      {emerald && kind === "monthly" && (
        <g>
          <path d="M24 13 33 24 24 35 15 24Z" fill="#008055" stroke="#fff6ce" strokeWidth="2" />
          <path d="M24 15 31 24H17Z" fill="#32ffc1" />
        </g>
      )}
    </svg>
  );
}
