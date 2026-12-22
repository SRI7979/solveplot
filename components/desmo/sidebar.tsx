import { Bookmark, History, Plus, ScanLine } from 'lucide-react'
import { cn } from '@/lib/utils'

export type View = 'solver' | 'history' | 'tricks'

const nav = [
  { id: 'solver' as const, label: 'Solver', icon: ScanLine },
  { id: 'history' as const, label: 'History', icon: History, count: 3 },
  { id: 'tricks' as const, label: 'Saved tricks', icon: Bookmark },
]

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden><path d="M2 11.5c2.2 0 2.6-7 6-7s3.8 7 6 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight">desmo</span>
    </span>
  )
}

export function Sidebar({ view, setView, onNew }: { view: View; setView: (v: View) => void; onNew: () => void }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 px-3 py-4 lg:flex" aria-label="Main navigation">
      <button onClick={() => setView('solver')} className="flex h-9 items-center rounded-xl px-2 text-left" aria-label="Desmo home"><Logo /></button>

      <button onClick={onNew} className="flex h-10 items-center gap-2 rounded-xl bg-card px-3 text-sm font-medium shadow-card transition-colors hover:bg-accent">
        <Plus className="size-4" />New problem
        <kbd className="ml-auto rounded-md border px-1.5 font-mono text-[10px] text-muted-foreground">N</kbd>
      </button>

      <nav className="flex flex-col gap-0.5">
        <span className="px-3 pb-2 text-xs text-muted-foreground">Workspace</span>
        {nav.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            aria-current={view === item.id ? 'page' : undefined}
            className={cn('flex h-9 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors', view === item.id ? 'bg-card font-medium text-foreground shadow-card' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}
          >
            <item.icon className="size-4" />
            {item.label}
            {item.count && <span className="ml-auto font-mono text-[11px] text-muted-foreground">{item.count}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex flex-col gap-2 rounded-2xl bg-card p-4 shadow-card">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">This week</span>
            <span className="text-muted-foreground tabular-nums">12 / 20</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-3/5 rounded-full bg-brand" /></div>
          <p className="text-xs leading-relaxed text-muted-foreground">8 more problems to hit your goal.</p>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-medium">JL</span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium">Jordan Lee</span>
            <span className="truncate text-xs text-muted-foreground">SAT · Oct 2026</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
