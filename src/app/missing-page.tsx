import Link from "next/link";
import { ArrowRight, History, House } from "lucide-react";
import { SolvePlotMark } from "@/components/solveplot-logo";
import { StudyBuddy } from "@/components/study/study-buddy";
import s from "./missing-page.module.css";

export default function MissingPage({ history = false }: { history?: boolean }) {
  return (
    <main className={s.sky}>
      <Link prefetch={false} href="/?landing=1" className={s.brand}><span><SolvePlotMark /></span>SolvePlot</Link>
      <div className={s.content}>
        <div className={s.code} aria-hidden="true">
          <svg className={s.trail} viewBox="0 0 560 230" fill="none">
            <path d="M8 185C84 223 256 193 226 146S171 214 278 130" stroke="#d9f8ff" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round" />
            <path d="M376 26q2 17 16 18-14 2-16 18-2-16-16-18 14-1 16-18M46 76q2 11 10 12-8 1-10 12-2-11-10-12 8-1 10-12" fill="#ffdf87"/>
            <path d="M197 39q2 12 11 13-9 1-11 13-2-12-11-13 9-1 11-13M504 146q2 16 16 18-14 1-16 18-2-17-16-18 14-2 16-18" fill="white"/>
          </svg>
          4<StudyBuddy pose="flight" className={s.buddy} />4
        </div>
        <h1><span>404 </span>{history ? "Problem not found" : "This page is off the map"}</h1>
        <p>{history ? "We couldn’t find this problem in your history." : "The link may be broken or the page may have moved."}</p>
        <div className={s.actions}>
          <Link prefetch={false} href={history ? "/history" : "/"}>
            {history ? <><History size={18}/>Back to history</> : <><House size={18}/>Go home</>}
          </Link>
          <Link prefetch={false} href="/tutor">Open Tutor <ArrowRight size={18}/></Link>
        </div>
      </div>
    </main>
  );
}
