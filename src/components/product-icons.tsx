import { BookOpen, Bookmark, ChartNoAxesCombined, GraduationCap, History, ListChecks, ScanLine, Settings } from "lucide-react";
import type { SVGProps } from "react";
import styles from "./product-icons.module.css";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
type Kind = "hint" | "solution" | "calculator" | "reference" | "notes" | "highlight" | "learn" | "solver" | "history" | "saved" | "settings" | "bank" | "math" | "graph" | "tutor";

/** Small, purpose-drawn product illustrations. Arrows and status symbols stay conventional. */
function ProductIcon({ kind, size = 20, className, ...props }: IconProps & { kind: Kind }) {
  return <svg {...props} width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
    className={`${styles.icon}${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false" data-product-icon={kind}>
    {kind === "hint" && <><path d="M4 5h16v13H9l-5 3V5Z" fill="var(--icon-amber-soft)" stroke="var(--icon-amber)" /><path d="M8 9h7M8 13h4" stroke="var(--icon-amber)" /><path d="m15 12 2 2-2 2" stroke="var(--icon-ink)" /></>}
    {kind === "solution" && <><path d="M7 3h13v16H7z" fill="var(--icon-violet-soft)" stroke="var(--icon-violet)" /><path d="M4 7v14h12" stroke="var(--icon-violet)" /><path d="m10 8 1 1 2-2m-3 7 1 1 2-2M15 8h2m-2 6h2" stroke="var(--icon-ink)" /></>}
    {kind === "calculator" && <><rect x="4" y="2.5" width="16" height="19" rx="3" fill="var(--icon-blue-soft)" stroke="var(--icon-blue)" /><path d="M7 6h10v4H7z" fill="var(--icon-blue)" stroke="none" /><path d="M8 14h1m-1 4h1m4-4h1m-1 4h1m3-4v4" stroke="var(--icon-ink)" strokeWidth="2" /></>}
    {kind === "reference" && <><path d="M4 4h16v16H4z" fill="var(--icon-teal-soft)" stroke="var(--icon-teal)" /><path d="m7 15 3-5 3 5m-5-2h4M15 8c0-2 3-2 3 0l-3 3h3" stroke="var(--icon-ink)" strokeWidth="1.3" /></>}
    {kind === "notes" && <><path d="M4 3h11l4 4v14H4V3Z" fill="var(--icon-amber-soft)" stroke="var(--icon-amber)" /><path d="M14 3v5h5M7 17h5" stroke="var(--icon-amber)" /><path d="m9 14 1-3 8-7 2 2-8 7-3 1Z" fill="var(--icon-amber)" stroke="var(--icon-ink)" strokeWidth="1.2" /></>}
    {kind === "highlight" && <><path d="M3 20h17" stroke="var(--icon-amber)" strokeWidth="3.5" opacity=".65" /><path d="m8 15 7-11 5 3-7 11-5-3Z" fill="var(--icon-amber-soft)" stroke="var(--icon-ink)" /><path d="m8 15-3 4 5-1m2-9 5 3" stroke="var(--icon-amber)" /></>}
    {kind === "learn" && <><path d="M12 5C8 2 4 3 2 4v15c3-1 6-1 10 1V5Z" fill="var(--icon-teal-soft)" stroke="var(--icon-teal)" /><path d="M12 5c4-3 8-2 10-1v15c-3-1-6-1-10 1V5Z" fill="var(--icon-blue-soft)" stroke="var(--icon-blue)" /><path d="M5 8h4m-4 4h4m6-4h4m-4 4h4" stroke="var(--icon-ink)" strokeWidth="1.2" /></>}
    {(kind === "solver" || kind === "graph") && <><rect x="3" y="3" width="18" height="18" rx="4" fill="var(--icon-blue-soft)" /><path d="M7 6v11h11" stroke="var(--icon-ink)" opacity=".65" /><path d="M5 15c5 0 5-8 9-8s3 6 6 6" stroke="var(--icon-blue)" strokeWidth="2" /><circle cx="13" cy="7.5" r="2" fill="var(--icon-blue)" /></>}
    {kind === "history" && <><circle cx="13" cy="12" r="8" fill="var(--icon-teal-soft)" /><path d="M5 7a8 8 0 1 1-1 8M3 3v5h5" stroke="var(--icon-teal)" /><path d="M13 7v5l4 2" stroke="var(--icon-ink)" /><circle cx="13" cy="12" r="1" fill="var(--icon-teal)" /></>}
    {kind === "saved" && <><path d="M7 3h13v15l-6.5-4-6.5 4V3Z" fill="var(--icon-violet-soft)" stroke="var(--icon-violet)" /><path d="M4 7v14l6-4" stroke="var(--icon-violet)" /><path d="M11 7h5" stroke="var(--icon-ink)" /></>}
    {kind === "settings" && <><rect x="3" y="3" width="18" height="18" rx="5" fill="var(--icon-teal-soft)" /><path d="M7 6v12m5-12v12m5-12v12" stroke="var(--icon-ink)" opacity=".6" /><path d="M5.5 9h3m2 6h3m2-6h3" stroke="var(--icon-teal)" strokeWidth="3" /></>}
    {kind === "bank" && <><path d="M5 3h14v18H5z" fill="var(--icon-blue-soft)" stroke="var(--icon-blue)" /><path d="M3 7h4m-4 5h4m-4 5h4M10 8h5m-5 4h5m-5 4h3" stroke="var(--icon-ink)" /><path d="m16 15 1 1 3-3" stroke="var(--icon-blue)" /></>}
    {kind === "math" && <><rect x="3" y="3" width="18" height="18" rx="5" fill="var(--icon-violet-soft)" /><path d="m7 8 4 8m-4 0 4-8m4 1h3m-3 5h3m-3 3h3" stroke="var(--icon-violet)" strokeWidth="1.8" /></>}
    {kind === "tutor" && <path d="M3 17c5 0 4-10 9-10s4 10 9 10M3 12h18" stroke="var(--icon-blue)" strokeWidth="2.2" />}
  </svg>;
}

export const HintIcon = (props: IconProps) => <ProductIcon kind="hint" {...props} />;
export const SolutionIcon = (props: IconProps) => <ProductIcon kind="solution" {...props} />;
export const CalculatorIcon = (props: IconProps) => <ProductIcon kind="calculator" {...props} />;
export const ReferenceIcon = (props: IconProps) => <ProductIcon kind="reference" {...props} />;
export const NotesIcon = (props: IconProps) => <ProductIcon kind="notes" {...props} />;
export const HighlightIcon = (props: IconProps) => <ProductIcon kind="highlight" {...props} />;
export const LearnIcon = (props: IconProps) => <BookOpen aria-hidden="true" {...props} />;
export const SolverIcon = (props: IconProps) => <ScanLine aria-hidden="true" {...props} />;
export const HistoryIcon = (props: IconProps) => <History aria-hidden="true" {...props} />;
export const SavedIcon = (props: IconProps) => <Bookmark aria-hidden="true" {...props} />;
export const SettingsIcon = (props: IconProps) => <Settings aria-hidden="true" {...props} />;
export const QuestionBankIcon = (props: IconProps) => <ListChecks aria-hidden="true" {...props} />;
export const MathIcon = (props: IconProps) => <GraduationCap aria-hidden="true" {...props} />;
export const GraphIcon = (props: IconProps) => <ChartNoAxesCombined aria-hidden="true" {...props} />;
export const SolvePlotTutorIcon = (props: IconProps) => <ProductIcon kind="tutor" {...props} />;
