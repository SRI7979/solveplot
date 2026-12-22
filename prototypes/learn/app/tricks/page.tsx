import Link from "next/link";
import { Bookmark, Plus } from "lucide-react";
import PreviewShell from "@learn/components/preview-shell";
import SavedTricks from "./saved-tricks";
import styles from "@learn/components/library-ui.module.css";

export const metadata = { title: "Saved tricks | SolvePlot preview" };
export default function TricksPage() { return <PreviewShell><div className={styles.page}>
  <header className={styles.heading}><div className={styles.title}><span className={styles.pageIcon}><Bookmark size={24} /></span><div><h1>Saved tricks</h1><p>Your collection of Desmos shortcuts.</p></div></div><Link href="/solve?new=1" className="primaryButton"><Plus size={17} />New problem</Link></header>
  <SavedTricks />
</div></PreviewShell>; }
