'use client'

import { useState } from 'react'
import { ArrowUpRight, Bookmark, ChevronRight, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export function HistoryView({ tricks, saved, trickSaved, onOpen, onTrick }: { tricks: boolean; saved: boolean; trickSaved: boolean; onOpen: () => void; onTrick: () => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(false)
  const rows = [
    { title: 'Absolute value, one clever filter', type: 'Absolute value', method: 'Desmos shortcut', equation: 'f(x) = (a − 6)|x − b| + 3', date: 'Just now', saved },
    { title: 'Find the intersection, find the answer', type: 'Systems', method: 'Visual', equation: 'y = 2x + 1,  y = x² − 2', date: 'Yesterday', saved: true },
    { title: 'Let regression do the heavy lifting', type: 'Quadratics', method: 'Desmos shortcut', equation: 'y₁ ~ ax₁² + bx₁ + c', date: 'Mon', saved: false },
  ].filter(r => (!filter || r.saved) && `${r.title} ${r.type}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-8 md:py-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{tricks ? 'Saved tricks' : 'History'}</h1>
        <p className="text-muted-foreground">{tricks ? 'The ideas that make the next question easier.' : 'Pick up a problem right where you left it.'}</p>
      </div>

      {tricks ? (
        <button onClick={onTrick} className="group flex flex-col gap-4 rounded-2xl bg-card p-6 text-left shadow-card transition-shadow hover:shadow-pop sm:flex-row sm:items-center">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Bookmark className="size-5" /></span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-xs text-muted-foreground">Lists and filters · {trickSaved ? 'Saved just now' : 'Sample trick'}</span>
            <h2 className="text-lg font-semibold tracking-tight">Test every answer choice at once</h2>
            <span className="math text-xl text-muted-foreground">A[A − 5 &gt; 6]</span>
          </div>
          <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </button>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex gap-1 rounded-xl bg-muted p-1">
              {['All', 'Saved'].map((label, i) => (
                <button key={label} onClick={() => setFilter(i === 1)} aria-pressed={filter === (i === 1)} className={cn('h-8 rounded-lg px-3.5 text-sm font-medium transition-all', filter === (i === 1) ? 'bg-card shadow-card' : 'text-muted-foreground hover:text-foreground')}>{label}</button>
              ))}
            </div>
            <label className="flex h-10 items-center gap-2 rounded-xl bg-card px-3 shadow-card focus-within:ring-2 focus-within:ring-ring/40 sm:w-64">
              <Search className="size-4 text-muted-foreground" />
              <input aria-label="Search history" placeholder="Search problems" value={query} onChange={e => setQuery(e.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </label>
          </div>
          <div className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-card">
            {rows.map((r, i) => (
              <button key={r.title} onClick={onOpen} className={cn('group flex items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-accent', i > 0 && 'border-t')}>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm font-medium">{r.title}{r.saved && <Bookmark className="size-3.5 fill-brand text-brand" />}</span>
                  <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><span className="shrink-0">{r.type}</span><span aria-hidden>·</span><span className="math truncate">{r.equation}</span></span>
                </div>
                <span className="hidden rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground sm:inline">{r.method}</span>
                <span className="w-16 text-right text-sm text-muted-foreground">{r.date}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            ))}
            {rows.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No problems match that search.</p>}
          </div>
        </div>
      )}
    </main>
  )
}
