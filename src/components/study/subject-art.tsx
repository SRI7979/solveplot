import { useId } from "react";

export default function SubjectArt({ math }: { math: boolean }) {
  const id = useId();
  const paper = "url(#" + id + "paper)";
  const edge = "url(#" + id + "edge)";
  return (
    <svg viewBox="0 0 250 186" aria-hidden fill="none" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={id + "paper"} x1="0" y1="0" x2=".9" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor={math ? "#b0f0ff" : "#ffe0fa"} />
        </linearGradient>
        <linearGradient id={id + "edge"} x1="0" y1="0" x2=".85" y2=".3">
          <stop stopColor={math ? "#1065b1" : "#743fb3"} />
          <stop offset="1" stopColor={math ? "#4ae8f6" : "#fb8be5"} />
        </linearGradient>
      </defs>
      <ellipse cx="143" cy="158" rx="95" ry="15" fill={math ? "#123cb8" : "#791479"} opacity=".22" />
      {math ? (
        <g>
          <g transform="rotate(-12 131 94)">
            <path d="M51 39 163 27 210 142 107 164Z" fill="#0c459f" opacity=".7" />
            <path d="M51 34 163 22 210 137 107 159Z" fill={paper} />
            <path
              d="M79 60l88-11M88 79l87-12M97 98l87-13M106 117l86-14M115 136l85-15M97 39l48 104m-27-106 47 102m-26-105 46 101"
              stroke="#87d0fa"
              strokeWidth="1"
            />
            <path d="M108 81q35 2 65 33M138 126q10-39 22-52" stroke="#2789cb" strokeWidth="2.4" />
            <circle cx="149" cy="96" r="4.5" fill="#1067b5" />
          </g>
          <g transform="rotate(11 160 65)">
            <path d="m161 43 -41 85 -6 16 13 -12 40 -74 42 75 12 9 -4 -16 -42 -83" fill="#234996" />
            <path d="M161 40l-41 84 8 5 43-78 37 75 8-4-41-82Z" fill="#f5fbff" />
            <path d="M125 88h83" stroke="#2359b7" strokeWidth="5" />
            <path d="M168 35V14" stroke="#142f74" strokeWidth="11" />
            <circle cx="168" cy="43" r="18" fill={edge} />
            <circle cx="168" cy="40" r="16" fill="#ffca51" />
            <circle cx="168" cy="40" r="6.2" fill="#fff5d5" />
            <path d="M204 116l14 -7 7 14 -14 7Z" fill="#ffba44" />
          </g>
          <path d="M45 128 95 78v52Z M72 119l14 -15v15Z" fillRule="evenodd" fill="#0c64ae" />
          <path d="M45 124 95 74v52Z M72 115l14 -15v15Z" fillRule="evenodd" fill="#93f9ee" />
        </g>
      ) : (
        <g transform="rotate(-10 134 103)">
          <path d="M35 61q52 -6 91 20 35 -16 91 -10l-6 86q-43 -8 -85 7 -55 -27 -85 -21Z" fill="#72267e" />
          <path d="M35 55q52 -6 91 20 35 -16 91 -10l-6 86q-43 -8 -85 7 -55 -27 -85 -21Z" fill="#b23ca0" />
          <path d="M42 54q47 -6 84 14 32 -16 83 -8l-7 82q-43 -7 -76 10 -46 -24 -78 -20Z" fill="#ffd1ec" />
          <path d="M47 44q45 0 79 24v80q-33 -23 -74 -25Z" fill={paper} />
          <path d="M126 68q32 -23 78 -16l-7 79q-33 -4 -71 17Z" fill="#fff7ec" />
          <path d="M126 68q14 -10 27 -13l-4 82 -23 11Z" fill="#ec87dc" opacity=".2" />
          <path
            d="M62 64q29 4 49 16M63 78q29 5 48 16M64 92q28 5 47 15M65 106q21 4 37 12M139 80q21-11 45-11M139 94q21-11 42-11M139 108q15-9 25-9"
            stroke="#d09ad1"
            strokeWidth="4"
          />
          <path d="M78 129l5 25 9-6 9 10-3-23Z" fill="#ffca5d" />
          <g transform="rotate(34 176 68)">
            <rect x="165" y="6" width="22" height="96" rx="6" fill="#eb688c" />
            <path d="M165 20h22v76h-22Z" fill="#ffc550" />
            <path d="M181 20h6v76h-6Z" fill="#fc924d" />
            <path d="M165 17h22v9h-22Z" fill="#fff3ca" />
            <path d="M165 96h22l-11 24Z" fill="#ffe3bf" />
            <path d="m172 111 4 9 4-9Z" fill="#672a7a" />
          </g>
        </g>
      )}
      <path d="m48 22 3 10 10 3-10 3-3 11-3-11-10-3 10-3zm174 32 2 8 7 2-7 2-2 8-2-8-7-2 7-2z" fill="#fff" />
      <circle cx="76" cy="21" r="3" fill="#ffeca5" />
    </svg>
  );
}
