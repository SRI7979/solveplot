type Scene = "math" | "english";

function Graph() {
  return (
    <>
      <g stroke="var(--rule)" strokeWidth="1.6">
        <path d="M14 108H234M81 10V170" />
        {[35, 58, 104, 127, 150, 173, 196, 219].map((x) => (
          <path key={x} d={"M" + x + " 104v8"} />
        ))}
        {[16, 39, 62, 85, 131, 154].map((y) => (
          <path key={y} d={"M77 " + y + "h8"} />
        ))}
        <path d="m228 103 6 5-6 5M76 16l5-6 5 6" />
        <path strokeDasharray="4 5" d="M81 44H176V108" />
      </g>
      <path d="M24 131C66 196 108 175 139 109S192 9 227 33" stroke="var(--ink)" strokeWidth="3.8" />
      <circle cx="176" cy="44" r="15" fill="var(--ink)" opacity=".18" />
      <circle cx="176" cy="44" r="6" fill="var(--ink)" stroke="var(--paper)" strokeWidth="2.5" />
      <text x="101" y="31" fill="var(--detail)" fontSize="23" fontFamily="Georgia,serif" fontStyle="italic">
        f(x)
      </text>
    </>
  );
}
function Passage() {
  return (
    <g transform="rotate(-7 125 90)">
      <path
        d="M50 37Q50 19 68 19H185Q198 19 198 32V154Q198 165 185 165H64Q50 165 50 151Z"
        fill="var(--sheet)"
        stroke="var(--rule)"
        strokeWidth="2"
      />
      <text x="69" y="80" fontSize="58" letterSpacing="-4" fill="var(--detail)" fontFamily="Georgia,serif">
        Aa
      </text>
      <path stroke="var(--rule)" strokeWidth="5" d="M72 99H173M72 116H173M72 133H138" />
      <path stroke="var(--ink)" strokeWidth="5" d="M72 116H123" />
      <path d="M151 19V53L161 46 171 53V19" fill="var(--ink)" />
      <g transform="rotate(34 193 101)">
        <rect
          x="184"
          y="36"
          width="18"
          height="99"
          rx="5"
          fill="var(--detail)"
          stroke="var(--sheet)"
          strokeWidth="2"
        />
        <path d="M184 52H202V133H184Z" fill="var(--ink)" />
        <path d="M184 133 193 153 202 133Z" fill="var(--detail)" />
        <path d="M193 152v-4" stroke="var(--ink)" strokeWidth="5" />
      </g>
    </g>
  );
}
export default function StudyArt({ scene }: { scene: Scene }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 250 180" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {scene === "math" ? <Graph /> : <Passage />}
    </svg>
  );
}
