'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ImageIcon, Plus, RefreshCw, Upload, X, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DesmosGraph } from './desmos-graph'
import { HistoryView } from './history'
import { PracticeDialog, TutorPanel } from './overlays'
import { Logo, Sidebar, type View } from './sidebar'
import { content, Solution } from './solution'
import { ThemeToggle } from './theme-toggle'

export type Method = 'shortcut' | 'visual' | 'algebra'
export type Phase = 'initial' | 'ready' | 'solving' | 'solved'

const modes = [
  { name: 'Desmos first', detail: 'Use the calculator where it counts.' },
  { name: 'Weaponized Desmos', detail: 'Let the calculator do the heavy lifting.' },
  { name: 'Fastest route', detail: 'The shortest path, with or without Desmos.' },
]
const stages = ['Reading the problem', 'Finding the simplest route', 'Preparing your graph', 'Linking each step']
const titles: Record<View, string> = { solver: 'Solver', history: 'History', tricks: 'Saved tricks' }

export function Workspace() {
  const [view, setView] = useState<View>('solver')
  const [phase, setPhase] = useState<Phase>('solved')
  const [method, setMethod] = useState<Method>('shortcut')
  const [active, setActive] = useState<number | null>(null)
  const [mode, setMode] = useState(0)
  const [modeOpen, setModeOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [trickSaved, setTrickSaved] = useState(false)
  const [mobileTab, setMobileTab] = useState<'solution' | 'graph'>('solution')
  const [tutor, setTutor] = useState<number | null>(null)
  const [practice, setPractice] = useState(false)
  const [stage, setStage] = useState(0)
  const [upload, setUpload] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const newProblem = () => { setPhase('initial'); setView('solver'); setTutor(null); setMobileTab('solution'); setUpload(null) }

  useEffect(() => {
    if (phase !== 'solving') return
    const timer = setInterval(() => setStage(s => s + 1), 650)
    const finish = setTimeout(() => { setPhase('solved'); setStage(0) }, 2800)
    return () => { clearInterval(timer); clearTimeout(finish) }
  }, [phase])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 2600)
    return () => clearTimeout(t)
  }, [notice])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setTutor(null); setPractice(false); setModeOpen(false); return }
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, [contenteditable], .desmos-host') || e.metaKey || e.ctrlKey) return
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); newProblem() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const receiveFile = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setNotice('Choose a PNG, JPG, or WebP image.')
    if (file.size > 10 * 1024 * 1024) return setNotice('Choose an image smaller than 10 MB.')
    const reader = new FileReader()
    reader.onload = () => { setUpload(reader.result as string); setPhase('ready') }
    reader.readAsDataURL(file)
  }
  const solve = () => { setStage(0); setPhase('solving'); setActive(null) }
  const changeMethod = (m: Method) => { setMethod(m); setActive(null); setTutor(null) }

  return (
    <div className="flex min-h-dvh bg-background">
      <Sidebar view={view} setView={setView} onNew={newProblem} />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl lg:static lg:rounded-t-2xl lg:bg-transparent lg:px-5">
            <Logo className="lg:hidden" />
            <div className="hidden items-center gap-2 text-sm lg:flex">
              <span className="text-muted-foreground">Workspace</span>
              <span className="text-subtle">/</span>
              <span className="font-medium">{titles[view]}</span>
              {view === 'solver' && phase === 'solved' && <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">SAT · Advanced math</span>}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              {view === 'solver' && (
                <div className="relative">
                  <button onClick={() => setModeOpen(!modeOpen)} aria-expanded={modeOpen} aria-haspopup="menu" className="flex h-9 items-center gap-2 rounded-xl px-3 text-sm shadow-card transition-colors hover:bg-accent">
                    <Zap className="size-3.5 text-brand" />
                    <span className="hidden sm:inline">{modes[mode].name}</span>
                    <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform', modeOpen && 'rotate-180')} />
                  </button>
                  {modeOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setModeOpen(false)} aria-hidden />
                      <div role="menu" className="absolute right-0 top-11 z-40 flex w-72 flex-col gap-0.5 rounded-2xl bg-popover p-1.5 shadow-pop animate-rise">
                        <span className="px-3 pb-1 pt-2 text-xs text-muted-foreground">Solving mode</span>
                        {modes.map((m, i) => (
                          <button key={m.name} role="menuitemradio" aria-checked={mode === i} onClick={() => { setMode(i); setModeOpen(false); setNotice(`Switched to ${m.name}`) }} className="flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent">
                            <span className="flex flex-1 flex-col gap-0.5">
                              <span className="text-sm font-medium">{m.name}</span>
                              <span className="text-xs text-muted-foreground">{m.detail}</span>
                            </span>
                            {mode === i && <Check className="mt-0.5 size-4 text-brand" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              <button onClick={newProblem} className="flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 lg:hidden">
                <Plus className="size-4" /><span className="hidden sm:inline">New</span>
              </button>
            </div>
          </header>

          {view !== 'solver' ? (
            <HistoryView tricks={view === 'tricks'} saved={saved} trickSaved={trickSaved} onOpen={() => { setView('solver'); setPhase('solved') }} onTrick={() => { setView('solver'); setPhase('solved'); setMethod('shortcut'); setTutor(1) }} />
          ) : (
            <>
              <div className="flex gap-1 border-b p-2 min-[820px]:hidden" role="tablist" aria-label="Workspace panels">
                {(['solution', 'graph'] as const).map(t => (
                  <button key={t} role="tab" aria-selected={mobileTab === t} onClick={() => setMobileTab(t)} className={cn('h-9 flex-1 rounded-xl text-sm font-medium capitalize transition-all', mobileTab === t ? 'bg-card shadow-card' : 'text-muted-foreground')}>{t === 'solution' ? 'Explanation' : 'Calculator'}</button>
                ))}
              </div>

              <main className="flex min-h-0 flex-1 flex-col gap-4 p-3 min-[820px]:grid min-[820px]:grid-cols-[minmax(300px,38%)_minmax(0,1fr)] min-[820px]:p-4 xl:gap-5 xl:p-5">
                <section aria-label="Problem and solution" className={cn('flex min-h-0 flex-col overflow-y-auto rounded-2xl bg-card shadow-card min-[820px]:h-[calc(100dvh-6rem)]', mobileTab !== 'solution' && 'hidden min-[820px]:flex')}>
                  <div className="flex flex-col gap-6 p-4 sm:p-5">
                    {phase === 'initial' ? (
                      <div
                        onDragOver={e => { e.preventDefault(); setDragging(true) }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={e => { e.preventDefault(); setDragging(false); receiveFile(e.dataTransfer.files[0]) }}
                        className={cn('flex min-h-[420px] flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed p-8 text-center transition-colors', dragging ? 'border-brand bg-brand-soft' : 'border-border')}
                      >
                        <span className="grid size-14 place-items-center rounded-2xl bg-muted"><Upload className="size-6 text-muted-foreground" /></span>
                        <div className="flex flex-col gap-1.5">
                          <h1 className="text-xl font-semibold tracking-tight">Drop in a problem</h1>
                          <p className="text-sm text-muted-foreground">Screenshot it, drop it here, and get the clever route.</p>
                        </div>
                        <button onClick={() => input.current?.click()} className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"><ImageIcon className="size-4" />Choose image</button>
                        <span className="text-xs text-muted-foreground">PNG, JPG, or WebP up to 10 MB</span>
                        <button onClick={() => setPhase('ready')} className="flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">Try the sample problem<ArrowRight className="size-3.5" /></button>
                      </div>
                    ) : (
                      <>
                        <figure className="flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <figcaption className="flex items-center gap-2 text-sm font-medium">
                              Problem
                              <span className="font-mono text-xs font-normal text-muted-foreground">{upload ? 'your-problem.png' : 'sat-practice-04.png'}</span>
                            </figcaption>
                            <div className="flex gap-0.5">
                              <button title="Replace image" aria-label="Replace problem image" onClick={() => input.current?.click()} className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"><RefreshCw className="size-3.5" /></button>
                              <button title="Remove image" aria-label="Remove problem image" onClick={newProblem} className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-3.5" /></button>
                            </div>
                          </div>
                          <div className="overflow-hidden rounded-xl border bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={upload || '/images/sat-problem.svg'} alt="f(x) = (a − 6)|x − b| + 3. The graph passes through (5, 3), and f(8) > 3. Which could be a + b? A: 5, B: 8, C: 11, D: 14." className="block h-auto w-full" />
                          </div>
                          {upload && <p className="text-xs text-muted-foreground">Your image is previewed only. This demo solves the sample problem.</p>}
                        </figure>

                        {phase === 'ready' && (
                          <button onClick={solve} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">Find the simplest route<ArrowRight className="size-4" /></button>
                        )}

                        {phase === 'solving' && (
                          <div className="flex flex-col gap-1 rounded-2xl border p-4" aria-live="polite">
                            <span className="pb-2 text-sm font-medium">Finding your shortcut</span>
                            {stages.map((s, i) => (
                              <div key={s} className={cn('flex h-9 items-center gap-3 text-sm transition-colors', i <= stage ? 'text-foreground' : 'text-subtle')}>
                                <span className="grid size-5 place-items-center">
                                  {i < stage ? <span className="grid size-5 place-items-center rounded-full bg-success/15 text-success"><Check className="size-3" strokeWidth={3} /></span>
                                    : i === stage ? <span className="size-2 animate-pulse rounded-full bg-brand" />
                                    : <span className="size-1.5 rounded-full bg-subtle" />}
                                </span>
                                {s}
                              </div>
                            ))}
                          </div>
                        )}

                        {phase === 'solved' && (
                          <Solution
                            method={method}
                            setMethod={changeMethod}
                            active={active}
                            setActive={setActive}
                            saved={saved}
                            onSave={() => { setSaved(!saved); setNotice(saved ? 'Removed from saved' : 'Saved to your history') }}
                            onExplain={setTutor}
                            onPractice={() => setPractice(true)}
                          />
                        )}
                      </>
                    )}
                    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Upload problem image" onChange={e => { receiveFile(e.target.files?.[0]); e.target.value = '' }} />
                  </div>
                </section>

                <section aria-label="Desmos calculator" className={cn('flex h-[calc(100dvh-8.5rem)] min-h-[480px] flex-col min-[820px]:h-[calc(100dvh-6rem)]', mobileTab !== 'graph' && 'hidden min-[820px]:flex')}>
                  <DesmosGraph method={method} active={active} setActive={setActive} solved={phase === 'solved'} stepLabels={content[method].steps.map(s => s.title)} />
                </section>
              </main>
            </>
          )}
        </div>
      </div>

      {tutor !== null && (
        <TutorPanel
          key={tutor}
          step={method === 'algebra' ? 2 : tutor}
          trickSaved={trickSaved}
          onToggleTrick={() => { setTrickSaved(!trickSaved); setNotice(trickSaved ? 'Trick removed' : 'Saved to your tricks') }}
          onPractice={() => setPractice(true)}
          onClose={() => setTutor(null)}
        />
      )}
      {practice && <PracticeDialog onClose={() => setPractice(false)} />}
      {notice && (
        <div role="status" className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-pop animate-rise">
          <Check className="size-4" />{notice}
        </div>
      )}
    </div>
  )
}
