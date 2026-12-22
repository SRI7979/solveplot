'use client'

import { useState } from 'react'
import { Bookmark, Check, ChevronRight, Lightbulb, Plus, Target, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const tutorCopy = [
  { eq: 'A = [5, 8, 11, 14]', title: 'Why make a list?', body: ['A list lets you test every answer choice at once. A is just a name for the four possible values of a + b.', 'Instead of substituting four times, you ask Desmos one question about the whole list.'] },
  { eq: 'A[A − 5 > 6]', title: 'What do the brackets do?', body: ['Square brackets after a list filter it. Desmos keeps only the values that make the condition inside true.', 'We know b = 5 and a > 6. Since A is a + b, subtracting 5 gives a. Only 14 − 5 > 6, so only 14 survives.'] },
  { eq: 'a + b > 11', title: 'Reading the inequality', body: ['With b = 5 and a > 6, the sum must be more than 11.', 'Scan the choices: 5, 8, and 11 are too small. 14 is the only one left.'] },
]

export function TutorPanel({ step, trickSaved, onToggleTrick, onPractice, onClose }: { step: number; trickSaved: boolean; onToggleTrick: () => void; onPractice: () => void; onClose: () => void }) {
  const [example, setExample] = useState(false)
  const copy = tutorCopy[step] ?? tutorCopy[1]
  return (
    <aside className="fixed inset-x-3 bottom-3 z-40 flex max-h-[80dvh] flex-col overflow-hidden rounded-2xl bg-popover shadow-pop animate-rise sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96" aria-label="Explanation">
      <div className="flex items-center justify-between px-5 pt-4">
        <span className="flex items-center gap-2 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand"><Lightbulb className="size-3.5" />Step {String(step + 1).padStart(2, '0')}</span>
        <button aria-label="Close explanation" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-4" /></button>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto p-5">
        <div className="rounded-xl bg-muted px-4 py-3"><span className="math text-xl">{copy.eq}</span></div>
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold tracking-tight">{copy.title}</h2>
          {copy.body.map(p => <p key={p} className="text-sm leading-relaxed text-muted-foreground">{p}</p>)}
        </div>
        {example && (
          <div className="flex flex-col gap-1.5 rounded-xl border p-4 animate-rise">
            <span className="math text-lg">L = [2, 4, 6]</span>
            <span className="math text-lg">L[L &gt; 3] → [4, 6]</span>
            <p className="text-xs text-muted-foreground">Keep the numbers greater than 3. Same idea, smaller numbers.</p>
          </div>
        )}
        <div className="flex flex-col overflow-hidden rounded-xl border">
          <button onClick={() => setExample(!example)} className="flex h-11 items-center gap-2.5 px-4 text-sm transition-colors hover:bg-accent">
            <Plus className={cn('size-4 text-muted-foreground transition-transform', example && 'rotate-45')} />{example ? 'Hide the tiny example' : 'Show a tiny example'}
            <ChevronRight className="ml-auto size-4 text-muted-foreground" />
          </button>
          <button onClick={onPractice} className="flex h-11 items-center gap-2.5 border-t px-4 text-sm transition-colors hover:bg-accent">
            <Target className="size-4 text-muted-foreground" />Give me a practice problem
            <ChevronRight className="ml-auto size-4 text-muted-foreground" />
          </button>
        </div>
        <button onClick={onToggleTrick} className={cn('flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors', trickSaved ? 'bg-brand-soft text-brand' : 'bg-primary text-primary-foreground hover:opacity-90')}>
          {trickSaved ? <Check className="size-4" /> : <Bookmark className="size-4" />}{trickSaved ? 'Saved to your tricks' : 'Save this trick'}
        </button>
      </div>
    </aside>
  )
}

export function PracticeDialog({ onClose }: { onClose: () => void }) {
  const [answer, setAnswer] = useState<number | null>(null)
  const correct = answer === 10
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="practice-title" onClick={e => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-5 rounded-3xl bg-popover p-6 shadow-pop animate-rise">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Same trick, new numbers</span>
            <h2 id="practice-title" className="text-xl font-semibold tracking-tight">Your turn</h2>
          </div>
          <button autoFocus aria-label="Close practice" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-4" /></button>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl bg-muted p-4">
          <span className="math text-xl">g(x) = (a − 4)|x − b| + 2</span>
          <p className="text-sm leading-relaxed text-muted-foreground">The graph passes through (3, 2), and g(6) &gt; 2. Which could be the value of a + b?</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[3, 5, 7, 10].map((n, i) => (
            <button key={n} onClick={() => setAnswer(n)} aria-pressed={answer === n} className={cn('flex h-12 items-center gap-3 rounded-xl border px-4 text-left transition-all', answer === n ? (correct ? 'border-success/50 bg-success/10' : 'border-destructive/40 bg-destructive/10') : 'hover:bg-accent')}>
              <span className="grid size-6 place-items-center rounded-md bg-muted font-mono text-xs text-muted-foreground">{'ABCD'[i]}</span>
              <span className="text-base font-medium tabular-nums">{n}</span>
            </button>
          ))}
        </div>
        {answer !== null && (
          <p role="status" className={cn('rounded-xl p-3 text-sm leading-relaxed animate-rise', correct ? 'bg-success/10' : 'bg-muted')}>
            {correct ? 'Exactly. b = 3 and a > 4, so a + b > 7. Only 10 works.' : 'Not quite. The vertex gives b = 3, and the graph opens upward, so a > 4. Look for a sum greater than 7.'}
          </p>
        )}
      </section>
    </div>
  )
}
