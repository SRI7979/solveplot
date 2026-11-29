import { BookOpen, Calculator, Highlighter, Lightbulb, SquareFunction, StickyNote, type LucideProps } from "lucide-react";
import styles from "./bank-icons.module.css";

// Familiar outline icons, with the existing practice colors.
export const HintIcon = (props: LucideProps) => <Lightbulb {...props} className={styles.amber} aria-hidden="true" />;
export const SolutionIcon = (props: LucideProps) => <BookOpen {...props} className={styles.violet} aria-hidden="true" />;
export const CalculatorIcon = (props: LucideProps) => <Calculator {...props} className={styles.blue} aria-hidden="true" />;
export const ReferenceIcon = (props: LucideProps) => <SquareFunction {...props} strokeWidth={1.6} className={styles.teal} aria-hidden="true" />;
export const NotesIcon = (props: LucideProps) => <StickyNote {...props} className={styles.amber} aria-hidden="true" />;
export const HighlightIcon = (props: LucideProps) => <Highlighter {...props} className={styles.amber} aria-hidden="true" />;
export { SolvePlotTutorIcon } from "@/components/product-icons";
