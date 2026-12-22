import type { EducationalGuide } from "@/content/educational-guides";

/** A small plotted motif for each guide: the same curves its worked example graphs, drawn quietly. */
export function GuideGlyph({ kind }: { kind: EducationalGuide["example"]["chart"] }) {
  return <svg viewBox="0 0 200 110" aria-hidden="true" focusable="false">
    <g stroke="var(--doc-border)" strokeWidth="1">{[40, 80, 120, 160].map(x => <line key={x} x1={x} x2={x} y1="0" y2="110" />)}{[27, 55, 83].map(y => <line key={y} x1="0" x2="200" y1={y} y2={y} />)}</g>
    <g fill="none" strokeWidth="2.4" strokeLinecap="round">
      {kind === "linear" && <><line x1="120" x2="120" y1="6" y2="104" stroke="var(--doc-plot)" /><path d="M10 96 L190 14" stroke="var(--doc-plot-alt)" strokeOpacity=".55" /></>}
      {kind === "systems" && <><path d="M14 92 L186 18" stroke="var(--doc-plot)" /><path d="M14 22 L186 84" stroke="var(--doc-plot-alt)" /></>}
      {kind === "regression" && <path d="M10 98 C 70 96 120 62 190 10" stroke="var(--doc-plot)" />}
      {kind === "quadratic" && <path d="M28 8 Q 100 190 172 8" stroke="var(--doc-plot)" />}
    </g>
    {kind === "regression" && <g fill="var(--doc-plot-point)" stroke="var(--doc-surface)" strokeWidth="2">{[[46, 95], [110, 70], [168, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" />)}</g>}
    {kind === "systems" && <circle cx="103" cy="55" r="5" fill="var(--doc-text)" stroke="var(--doc-surface)" strokeWidth="2" />}
    {kind === "linear" && <circle cx="120" cy="88" r="5" fill="var(--doc-text)" stroke="var(--doc-surface)" strokeWidth="2" />}
    {kind === "quadratic" && <g fill="var(--doc-surface)" stroke="var(--doc-text)" strokeWidth="2.2"><circle cx="58" cy="55" r="4.5" /><circle cx="142" cy="55" r="4.5" /></g>}
  </svg>;
}
