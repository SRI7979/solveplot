import type { BankDomain } from "@/lib/question-bank-types";

type DiagramKind = "line" | "parabola" | "scatter" | "circle" | "systems" | "triangle"
  | "number-line" | "coordinates" | "inequality" | "tiles" | "roots" | "exponential"
  | "ratio" | "percent" | "box-plot" | "probability" | "interval" | "study" | "cube" | "angles";

const skillDiagrams: Record<string, DiagramKind> = {
  "linear-one": "number-line",
  "linear-functions": "line",
  "linear-two": "coordinates",
  "linear-systems": "systems",
  "linear-inequalities": "inequality",
  "equivalent-expressions": "tiles",
  "nonlinear-equations": "roots",
  "nonlinear-functions": "exponential",
  "ratios-units": "ratio",
  "percentages": "percent",
  "one-variable-data": "box-plot",
  "two-variable-data": "scatter",
  "probability": "probability",
  "inference": "interval",
  "statistical-claims": "study",
  "area-volume": "cube",
  "lines-triangles": "angles",
  "right-triangle-trig": "triangle",
  "circles": "circle",
};

function kindFor(domain: BankDomain, skill?: string): DiagramKind {
  if (skill && skillDiagrams[skill]) return skillDiagrams[skill];
  return domain === "Algebra" ? "line" : domain === "Advanced Math" ? "parabola" : domain === "Geometry and Trigonometry" ? "circle" : "scatter";
}

/** Topic illustrations, not graphs or answer clues for a particular question. */
export default function BankDiagram({ domain, skill, className }: { domain: BankDomain; skill?: string; className?: string }) {
  const kind = kindFor(domain, skill);
  return <svg viewBox="0 0 240 126" className={className} aria-hidden="true" focusable="false" fill="none">
    <g stroke="currentColor" strokeWidth="1" opacity=".12">
      {[40, 80, 120, 160, 200].map(x => <path key={x} d={`M${x} 12V114`} />)}
      {[28, 56, 84, 112].map(y => <path key={y} d={`M20 ${y}H220`} />)}
    </g>
    {["line", "parabola", "scatter", "systems", "coordinates", "roots", "exponential"].includes(kind) && <g stroke="currentColor" strokeWidth="1.4" opacity=".3"><path d="M20 105H224M42 114V12" /></g>}
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {kind === "line" && <><path d="M26 98L211 25" /><circle cx="116" cy="62.5" r="5" fill="currentColor" stroke="none" /><path d="M116 63V105M42 63H116" strokeWidth="1.4" strokeDasharray="3 5" opacity=".55" /></>}
      {kind === "parabola" && <><path d="M53 20Q121 181 202 20" /><circle cx="126" cy="100" r="4" fill="currentColor" stroke="none" /><path d="M126 96V18" strokeWidth="1.4" strokeDasharray="3 5" opacity=".4" /></>}
      {kind === "scatter" && <><path d="M28 99L211 28" opacity=".6" />{[[42,84],[66,89],[87,63],[113,71],[141,48],[169,50],[197,23]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="4" fill="currentColor" stroke="none" />)}</>}
      {kind === "circle" && <><circle cx="125" cy="64" r="44" /><path d="M125 64L155 32M125 64L164 85" /><path d="M125 64V20" strokeWidth="1.4" strokeDasharray="3 5" opacity=".5" /><circle cx="125" cy="64" r="3" fill="currentColor" stroke="none" /><path d="M138 50Q148 61 140 72" strokeWidth="1.5" /></>}
      {kind === "systems" && <><path d="M27 98L213 26M48 23L201 104" opacity=".85" /><circle cx="125" cy="60" r="6" fill="currentColor" stroke="none" /></>}
      {kind === "triangle" && <><path d="M59 101H197L59 20Z" /><path d="M59 84H76V101" strokeWidth="1.5" /><path d="M170 101Q170 91 175 88" strokeWidth="1.5" /></>}
      {kind === "number-line" && <><path d="M30 76H210M30 76L39 70M30 76L39 82M210 76L201 70M210 76L201 82" opacity=".55" />{[60,90,120,150,180].map(x => <path key={x} d={`M${x} 69V83`} strokeWidth="2" />)}<circle cx="150" cy="76" r="6" fill="currentColor" /><path d="M150 32V56M143 49L150 56L157 49" /></>}
      {kind === "coordinates" && <><path d="M42 38H168V105" strokeDasharray="5 6" opacity=".55" /><path d="M67 93L195 26" strokeWidth="2" opacity=".35" /><circle cx="168" cy="38" r="7" fill="currentColor" /><path d="M158 105H178M42 28V48" /></>}
      {kind === "inequality" && <><path d="M28 76H213" opacity=".4" /><path d="M92 76H205M193 66L205 76L193 86" strokeWidth="6" /><circle cx="83" cy="76" r="9" /><path d="M56 95V101M119 95V101M151 95V101M183 95V101" strokeWidth="2" opacity=".5" /><path d="M97 31L116 41L97 51M133 31V51M146 31V51" strokeWidth="2.5" /></>}
      {kind === "tiles" && <><rect x="32" y="30" width="58" height="66" rx="4" fill="currentColor" fillOpacity=".12" /><path d="M61 30V96" strokeWidth="1.5" /><path d="M106 55H128M106 69H128" /><rect x="144" y="30" width="25" height="66" rx="3" /><rect x="181" y="30" width="25" height="66" rx="3" /></>}
      {kind === "roots" && <><path d="M58 20Q120 168 187 20" /><path d="M30 66H214" opacity=".65" /><circle cx="82" cy="66" r="5" fill="currentColor" /><circle cx="162" cy="66" r="5" fill="currentColor" /></>}
      {kind === "exponential" && <><path d="M35 101C130 101 166 84 193 20" /><path d="M178 33L193 20L194 40" strokeWidth="2" /><circle cx="132" cy="90" r="4" fill="currentColor" /></>}
      {kind === "ratio" && <>{[65,105].map(x => <rect key={`top-${x}`} x={x} y="27" width="28" height="28" rx="4" fill="currentColor" fillOpacity=".25" />)}{[65,105,145].map(x => <rect key={`bottom-${x}`} x={x} y="71" width="28" height="28" rx="4" />)}<path d="M48 27H38V99H48" strokeWidth="2" opacity=".65" /></>}
      {kind === "percent" && <><circle cx="120" cy="64" r="41" opacity=".3" strokeWidth="13" /><path d="M120 23A41 41 0 1 1 79 64" strokeWidth="13" /><path d="M109 77L132 51" /><circle cx="108" cy="51" r="4" /><circle cx="133" cy="77" r="4" /></>}
      {kind === "box-plot" && <><path d="M37 64H80M160 64H203M37 45V83M203 45V83" /><rect x="80" y="36" width="80" height="56" rx="3" fill="currentColor" fillOpacity=".12" /><path d="M114 36V92" /><path d="M37 107H203" strokeWidth="1.5" opacity=".4" /></>}
      {kind === "probability" && <><path d="M48 63L106 34M48 63L106 92M113 34L180 19M113 34L180 49M113 92L180 78M113 92L180 108" strokeWidth="2" opacity=".65" />{[[40,63],[112,34],[112,92],[187,19],[187,49],[187,78],[187,108]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r={i < 3 ? 7 : 5} fill="currentColor" fillOpacity={i === 3 ? 1 : .18} />)}</>}
      {kind === "interval" && <><path d="M26 92C76 92 83 23 120 23C157 23 164 92 214 92" opacity=".6" /><path d="M79 73V105M161 73V105M79 99H161" /><path d="M120 31V90" strokeDasharray="4 6" strokeWidth="2" /><circle cx="120" cy="99" r="5" fill="currentColor" /></>}
      {kind === "study" && <><rect x="28" y="26" width="71" height="77" rx="11" strokeWidth="2" /><rect x="142" y="26" width="71" height="77" rx="11" strokeWidth="2" />{[49,78,163,192].flatMap(x => [47,80].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="currentColor" fillOpacity={x>100 ? .4 : .1} strokeWidth="2" />))}<path d="M110 55H130M110 73H130" strokeWidth="2.5" /></>}
      {kind === "cube" && <><path d="M73 42L125 17L180 42L128 68ZM73 42V92L128 117L180 91V42M128 68V117" /><path d="M125 17V67L73 92M125 67L180 91" strokeWidth="1.5" strokeDasharray="4 6" opacity=".45" /></>}
      {kind === "angles" && <><path d="M37 38H206M37 89H206M79 113L164 13" /><path d="M127 38Q132 52 144 52M84 89Q89 103 101 103" /><path d="M55 32L63 38L55 44M55 83L63 89L55 95" strokeWidth="2" opacity=".5" /></>}
    </g>
  </svg>;
}
