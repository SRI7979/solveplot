'use client'

import { useEffect, useRef, useState } from 'react'
import { Expand, Minimize2, RotateCcw } from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import type { Method } from './workspace'

const DESMOS_SRC = 'https://www.desmos.com/api/v1.11/calculator.js?apiKey=' + encodeURIComponent(process.env.NEXT_PUBLIC_DESMOS_API_KEY || '')

type DesmosExpression = Record<string, unknown> & { id: string }
type DesmosCalculator = {
  setExpression: (e: DesmosExpression) => void
  setBlank: () => void
  setMathBounds: (b: { left: number; right: number; bottom: number; top: number }) => void
  updateSettings: (s: Record<string, unknown>) => void
  destroy: () => void
}
declare global {
  interface Window { Desmos?: { GraphingCalculator: (el: HTMLElement, opts?: Record<string, unknown>) => DesmosCalculator } }
}

let loader: Promise<void> | null = null
function loadDesmos() {
  if (typeof window !== 'undefined' && window.Desmos) return Promise.resolve()
  loader ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = DESMOS_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => { loader = null; reject(new Error('Desmos failed to load')) }
    document.head.appendChild(script)
  })
  return loader
}

const BRAND = '#2d6cdf'
const ACCENT = '#c74440'
const MUTED = '#6b6b74'
const BOUNDS = { left: -3, right: 13, bottom: -3, top: 16 }

const shared: DesmosExpression[] = [
  { id: 'a', latex: 'a=9', sliderBounds: { min: 0, max: 14, step: 1 } },
  { id: 'b', latex: 'b=5', sliderBounds: { min: 0, max: 10, step: 1 } },
  { id: 'f', latex: 'f\\left(x\\right)=\\left(a-6\\right)\\left|x-b\\right|+3', color: BRAND, lineWidth: 3 },
  { id: 'vertex', latex: '\\left(b,3\\right)', color: BRAND, label: 'vertex', showLabel: true },
  { id: 'check', latex: '\\left(8,f\\left(8\\right)\\right)', color: ACCENT, showLabel: true },
  { id: 'floor', latex: 'y=3', color: MUTED, lineStyle: 'DASHED', lineWidth: 1.5 },
]

const scenes: Record<Method, { expressions: DesmosExpression[]; steps: string[][] }> = {
  shortcut: {
    expressions: [
      { id: 'n0', type: 'text', text: 'Step 01 · Put every answer choice in one list' },
      { id: 's0', latex: 'A=\\left[5,8,11,14\\right]' },
      { id: 'n1', type: 'text', text: 'Step 02 · Keep only the choice where a = A − 5 > 6' },
      { id: 's1', latex: 'A\\left[A-5>6\\right]' },
      { id: 'n2', type: 'text', text: 'Visual check · drag the sliders' },
      ...shared,
    ],
    steps: [['s0'], ['s1']],
  },
  visual: {
    expressions: [
      { id: 'n0', type: 'text', text: 'Step 01 · Plot a candidate with a + b = 14' },
      ...shared.slice(0, 3),
      { id: 'n1', type: 'text', text: 'Step 02 · Check the vertex and f(8)' },
      ...shared.slice(3),
    ],
    steps: [['f'], ['vertex', 'check']],
  },
  algebra: {
    expressions: [
      { id: 'n0', type: 'text', text: 'Check your algebra · the vertex sits at (b, 3)' },
      ...shared,
    ],
    steps: [['vertex'], ['check', 'floor'], ['f']],
  },
}

const graphable = new Set(['f', 'vertex', 'check', 'floor'])

export function DesmosGraph({ method, active, setActive, stepLabels, solved }: { method: Method; active: number | null; setActive: (n: number | null) => void; stepLabels: string[]; solved: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const calc = useRef<DesmosCalculator | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [expanded, setExpanded] = useState(false)
  const dark = useTheme().resolvedTheme === 'dark'
  const darkRef = useRef(dark)
  useEffect(() => { darkRef.current = dark }, [dark])

  useEffect(() => {
    let cancelled = false
    loadDesmos().then(() => {
      if (cancelled || !host.current || !window.Desmos) return
      calc.current = window.Desmos.GraphingCalculator(host.current, {
        border: false,
        keypad: true,
        settingsMenu: true,
        expressionsTopbar: true,
        fontSize: 14,
        invertedColors: darkRef.current,
      })
      setStatus('ready')
    }).catch(() => !cancelled && setStatus('error'))
    return () => { cancelled = true; calc.current?.destroy(); calc.current = null }
  }, [])

  useEffect(() => { calc.current?.updateSettings({ invertedColors: dark }) }, [dark, status])

  useEffect(() => {
    const c = calc.current
    if (!c || status !== 'ready') return
    c.setBlank()
    c.setMathBounds(BOUNDS)
    // invertedColors flips every hue, so pre-invert our palette to keep blue curves blue in dark mode.
    const palette: Record<string, string> = dark ? { [BRAND]: '#946400', [ACCENT]: '#00a3a3', [MUTED]: '#6e6e66' } : {}
    if (solved) scenes[method].expressions.forEach(e => c.setExpression(typeof e.color === 'string' && palette[e.color] ? { ...e, color: palette[e.color] } : e))
  }, [method, solved, status, dark])

  useEffect(() => {
    const c = calc.current
    if (!c || status !== 'ready' || !solved) return
    const highlighted = active === null ? [] : scenes[method].steps[active] ?? []
    graphable.forEach(id => {
      const on = highlighted.includes(id)
      c.setExpression({ id, lineWidth: on ? 5 : id === 'floor' ? 1.5 : 3, pointSize: on ? 16 : 10 })
    })
  }, [active, method, solved, status])

  useEffect(() => {
    if (!expanded) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [expanded])

  return (
    <>
      {expanded && <div className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm" onClick={() => setExpanded(false)} aria-hidden />}
      <div className={cn('flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-card shadow-card', expanded && 'fixed inset-4 z-50 shadow-pop md:inset-8')}>
        <div className="flex h-12 shrink-0 items-center gap-3 border-b px-3 pl-4">
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium">
            <span className="relative flex size-2">
              <span className={cn('absolute inline-flex size-full rounded-full', status === 'ready' ? 'bg-success' : status === 'error' ? 'bg-destructive' : 'bg-subtle')} />
              {status === 'ready' && <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-40" />}
            </span>
            Desmos
          </div>

          {solved && (
            <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-hidden border-l pl-3 md:flex" role="list" aria-label="Steps linked to the calculator">
              {stepLabels.map((label, i) => (
                <button
                  key={label}
                  role="listitem"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={cn('flex h-7 min-w-0 items-center gap-1.5 rounded-full px-2.5 text-xs transition-colors', active === i ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}
                >
                  <span className="font-mono text-[10px] opacity-70">{String(i + 1).padStart(2, '0')}</span>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="ml-auto flex items-center gap-1">
            <button aria-label="Reset graph view" title="Reset view" onClick={() => calc.current?.setMathBounds(BOUNDS)} className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
              <RotateCcw className="size-4" />
            </button>
            <button aria-label={expanded ? 'Exit full screen' : 'Full screen'} title={expanded ? 'Exit full screen' : 'Full screen'} onClick={() => setExpanded(!expanded)} className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
              {expanded ? <Minimize2 className="size-4" /> : <Expand className="size-4" />}
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div ref={host} className="desmos-host absolute inset-0" />
          {status === 'loading' && (
            <div className="absolute inset-0 flex">
              <div className="flex w-[38%] max-w-80 flex-col gap-3 border-r p-4">
                {[0, 1, 2, 3].map(i => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}
              </div>
              <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Loading Desmos…</div>
            </div>
          )}
          {status === 'error' && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center">
              <div className="flex max-w-xs flex-col gap-2">
                <p className="text-sm font-medium">The calculator couldn&apos;t load.</p>
                <p className="text-sm text-muted-foreground">Check your connection or any content blockers, then refresh.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
