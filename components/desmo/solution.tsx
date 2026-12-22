import { ArrowRight, Bookmark, Check, CornerDownRight, Lightbulb, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Method } from './workspace'

export const strategies = [
  { id: 'shortcut' as const, name: 'Shortcut', detail: '2 rows, almost no algebra' },
  { id: 'visual' as const, name: 'Visual', detail: 'Read the shape of the graph' },
  { id: 'algebra' as const, name: 'Algebra', detail: '3 steps, by hand' },
]

const M = ({ children }: { children: React.ReactNode }) => <span className="math text-[1.05em] text-foreground">{children}</span>

export const content: Record<Method, { idea: React.ReactNode; steps: { title: string; expression: string; text: string }[] }> = {
  shortcut: {
    idea: <>The vertex gives <M>b = 5</M>. The graph rises to the right, so <M>a &gt; 6</M>. Let Desmos test every answer choice at once.</>,
    steps: [
      { title: 'Give Desmos the answer choices', expression: 'A = [5, 8, 11, 14]', text: 'Put every possible value of a + b into a single list.' },
      { title: 'Keep only the choice that works', expression: 'A[A − 5 > 6]', text: 'Subtract b = 5 from each choice. Desmos keeps it only if a > 6.' },
    ],
  },
  visual: {
    idea: <>Find the vertex, then check which way the arms open. An upward V means the coefficient is positive, so test the only choice above 11.</>,
    steps: [
      { title: 'Plot a candidate function', expression: 'f(x) = 3|x − 5| + 3', text: 'Try a = 9 and b = 5, which gives a + b = 14.' },
      { title: 'Check both conditions', expression: 'f(5) = 3,  f(8) = 12', text: 'The vertex is (5, 3), and the graph sits above 3 at x = 8.' },
    ],
  },
  algebra: {
    idea: <>Use the given point to pin down <M>b</M>, then use the inequality to bound <M>a</M>. Desmos is only here to check your work.</>,
    steps: [
      { title: 'Substitute the given point', expression: '(a − 6)|5 − b| = 0', text: 'Since f(8) > 3, a − 6 can’t be zero. So |5 − b| = 0 and b = 5.' },
      { title: 'Use the inequality', expression: '3(a − 6) + 3 > 3', text: 'Substitute x = 8 and b = 5, then simplify to a > 6.' },
      { title: 'Find the possible sum', expression: 'a + b > 11', text: 'Of the four answer choices, only 14 is greater than 11.' },
    ],
  },
}

type Props = {
  method: Method
  setMethod: (m: Method) => void
  active: number | null
  setActive: (n: number | null) => void
  saved: boolean
  onSave: () => void
  onExplain: (n: number) => void
  onPractice: () => void
}

export function Solution({ method, setMethod, active, setActive, saved, onSave, onExplain, onPractice }: Props) {
  const current = content[method]
  return (
    <div className="flex flex-col gap-6 animate-rise">
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-muted/60 p-4">
        <div className="flex items-center gap-4">
          <div className="grid size-12 place-items-center rounded-xl bg-card text-lg font-semibold shadow-card">D</div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Answer</span>
            <span className="flex items-center gap-2 text-2xl font-semibold tracking-tight tabular-nums">
              14
              <span className="grid size-5 place-items-center rounded-full bg-success/15 text-success"><Check className="size-3" strokeWidth={3} /></span>
            </span>
          </div>
        </div>
        <button onClick={onSave} aria-pressed={saved} className={cn('flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors', saved ? 'bg-brand-soft text-brand' : 'bg-card text-foreground shadow-card hover:bg-accent')}>
          {saved ? <Check className="size-4" /> : <Bookmark className="size-4" />}
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Choose your route</h2>
          <span className="text-xs text-muted-foreground">{strategies.find(s => s.id === method)?.detail}</span>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1" role="tablist" aria-label="Solving method">
          {strategies.map(s => (
            <button
              key={s.id}
              role="tab"
              aria-selected={method === s.id}
              onClick={() => setMethod(s.id)}
              className={cn('relative flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition-all', method === s.id ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground')}
            >
              {s.id === 'shortcut' && <Sparkles className={cn('size-3.5', method === s.id && 'text-brand')} />}
              <span className="truncate font-semibold">{s.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 rounded-2xl border border-brand/15 bg-brand-soft p-4">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand" />
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">The idea</h3>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{current.idea}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">{method === 'algebra' ? 'The math' : 'In Desmos'}</h2>
          <span className="text-xs text-muted-foreground">Hover a step to see it on the graph</span>
        </div>
        <ol className="flex flex-col">
          {current.steps.map((step, i) => (
            <li
              key={method + i}
              className="group relative flex gap-3 pb-5 last:pb-0"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {i < current.steps.length - 1 && <span aria-hidden className="absolute left-3 top-8 bottom-1 w-px bg-border" />}
              <span className={cn('relative grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px] transition-colors', active === i ? 'bg-brand text-white' : 'bg-muted text-muted-foreground')}>
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
                <h3 className="text-sm font-medium">{step.title}</h3>
                <button
                  onClick={() => onExplain(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`Explain ${step.expression}`}
                  className={cn('flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-all', active === i ? 'border-brand/40 bg-brand-soft' : 'bg-muted/40 hover:bg-muted')}
                >
                  <span className={cn('math truncate text-xl', active === i && 'text-brand')}>{step.expression}</span>
                  <span className={cn('flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs transition-opacity', active === i ? 'text-brand opacity-100' : 'text-muted-foreground opacity-0 group-hover:opacity-100')}>
                    <Lightbulb className="size-3.5" />Explain
                  </span>
                </button>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex items-start gap-3 rounded-2xl bg-success/10 p-4">
        <CornerDownRight className="mt-0.5 size-4 shrink-0 text-success" />
        <p className="text-sm leading-relaxed">
          {method === 'shortcut'
            ? <>Desmos returns <span className="rounded-md bg-card px-1.5 py-0.5 font-mono text-[13px] shadow-card">[14]</span>. That&apos;s your answer, choice D.</>
            : <>Only <strong className="font-semibold">14</strong> satisfies both conditions. That&apos;s choice D.</>}
        </p>
      </div>

      <div className="flex gap-2">
        <button onClick={onPractice} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
          Try a similar problem<ArrowRight className="size-4" />
        </button>
        <button onClick={() => onExplain(Math.min(1, current.steps.length - 1))} className="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium shadow-card transition-colors hover:bg-accent">
          <Lightbulb className="size-4" />Explain
        </button>
      </div>
    </div>
  )
}
