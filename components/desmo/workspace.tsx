'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, ChevronRight, Command, FileImage, History, Lightbulb, PanelLeftClose, Plus, ScanLine, Settings2, X, Zap } from 'lucide-react'
import { Calculator } from './calculator'
import { Solution } from './solution'
import { HistoryView } from './history'

export type Method = 'shortcut' | 'visual' | 'algebra'
export type Phase = 'initial' | 'ready' | 'solving' | 'solved'
const modes = ['Desmos First', 'Weaponized Desmos', 'Fastest SAT Method']
const stages = ['Reading the problem', 'Finding the simplest route', 'Preparing your calculator', 'Connecting the explanation']

export function Workspace() {
  const [view, setView] = useState<'solver' | 'history' | 'tricks'>('solver')
  const [phase, setPhase] = useState<Phase>('solved')
  const [method, setMethod] = useState<Method>('shortcut')
  const [active, setActive] = useState<number | null>(null)
  const [mode, setMode] = useState(0)
  const [modeOpen, setModeOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [trickSaved, setTrickSaved] = useState(false)
  const [mobileTab, setMobileTab] = useState('solution')
  const [tutor, setTutor] = useState<number | null>(null)
  const [example, setExample] = useState(false)
  const [practice, setPractice] = useState(false)
  const [practiceAnswer, setPracticeAnswer] = useState<number | null>(null)
  const [stage, setStage] = useState(0)
  const [upload, setUpload] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (phase !== 'solving') return
    const timer = setInterval(() => setStage(s => s + 1), 750)
    const finish = setTimeout(() => { setPhase('solved'); setStage(0) }, 3200)
    return () => { clearInterval(timer); clearTimeout(finish) }
  }, [phase])
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 2800); return () => clearTimeout(t) }, [notice])
  useEffect(() => { const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setTutor(null); setPractice(false); setModeOpen(false) } }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close) }, [])
  const newProblem = () => { setPhase('initial'); setView('solver'); setTutor(null); setMobileTab('solution'); setUpload(null) }
  const receiveFile = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setNotice('Choose a PNG, JPG, or WebP image.'); return }
    if (file.size > 10 * 1024 * 1024) { setNotice('Please choose an image smaller than 10 MB.'); return }
    const reader = new FileReader(); reader.onload = () => { setUpload(reader.result as string); setPhase('ready') }; reader.readAsDataURL(file)
  }
  const solve = () => { setStage(0); setPhase('solving'); setActive(null) }
  const openTutor = (id: number) => { setTutor(id); setExample(false) }
  return (
    <div className="desmo-app">
      <aside className="rail" aria-label="Main navigation">
        <button className="brand-mark" aria-label="Desmo home" onClick={() => { setView('solver'); setPhase('solved') }}><span /><span /><span /></button>
        <div className="rail-divider" />
        <button className="rail-new" title="New problem" aria-label="New problem" onClick={newProblem}><Plus size={20} /></button>
        <nav>
          <button className={view === 'solver' ? 'rail-link active' : 'rail-link'} aria-label="Solver" title="Solver" onClick={() => setView('solver')}><ScanLine size={21} /></button>
          <button className={view === 'history' ? 'rail-link active' : 'rail-link'} aria-label="History" title="History" onClick={() => setView('history')}><History size={21} /></button>
          <button className={view === 'tricks' ? 'rail-link active' : 'rail-link'} aria-label="Saved tricks" title="Saved tricks" onClick={() => setView('tricks')}><Bookmark size={20} /></button>
        </nav>
        <div className="rail-bottom"><span className="prototype-dot" title="Interactive design prototype" /><button className="avatar" aria-label="About this prototype" onClick={() => setNotice('Desmo design lab · Interactive prototype. Nothing leaves your browser.')}>JL</button></div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="wordmark">desmo<span className="wordmark-dot">.</span></div><span className="topbar-divider" />
          <span className="breadcrumb">Workspace</span><ChevronRight size={13} /><span className="current-page">{view === 'solver' ? 'Math solver' : view === 'history' ? 'History' : 'Saved tricks'}</span>
          <div className="topbar-right"><span className="lab-label">DESIGN LAB <span>01</span></span><button className="new-problem" onClick={newProblem}><Plus size={15} />New problem <kbd>N</kbd></button></div>
        </header>
        {view !== 'solver' ? <HistoryView tricks={view === 'tricks'} saved={saved} trickSaved={trickSaved} onOpen={() => { setView('solver'); setPhase('solved') }} onTrick={() => { setView('solver'); setPhase('solved'); openTutor(2) }} /> : <>
          <div className="workspace-heading"><div><div className="eyebrow">YOUR MATH WORKSPACE</div><h1>Less work. More understanding.</h1></div><div className="mode-wrap"><button className="mode-button" onClick={() => setModeOpen(!modeOpen)} aria-expanded={modeOpen}><span className="mode-icon"><Zap size={14} /></span><span><span className="mode-caption">SOLVING MODE</span>{modes[mode]}</span><ChevronDown size={14} /></button>{modeOpen && <div className="mode-menu">{modes.map((m, i) => <button key={m} onClick={() => { setMode(i); setModeOpen(false); setNotice(`Solver mindset: ${m}. Demo uses the same sample problem.`) }}><span>{m}<small>{['Use the calculator where it counts.', 'Let the calculator do the heavy lifting.', 'The shortest route, with or without Desmos.'][i]}</small></span>{mode === i && <Check size={15} />}</button>)}</div>}</div></div>
          <div className="mobile-tabs"><button className={mobileTab === 'solution' ? 'selected' : ''} onClick={() => setMobileTab('solution')}>Solution</button><button className={mobileTab === 'calculator' ? 'selected' : ''} onClick={() => setMobileTab('calculator')}>Calculator <span>3</span></button></div>
          <main className={`solver-layout mobile-${mobileTab}`}>
            <section className="intelligence-panel" aria-label="Solution">
              <div className="panel-label"><span><ScanLine size={15} />PROBLEM <span className="subtle-mono">01</span></span><span className="text-muted">SAT Math <span className="tiny-dot">·</span> Advanced math</span></div>
              {phase === 'initial' ? <div className="upload-area" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); receiveFile(e.dataTransfer.files[0]) }}><div className="upload-symbol"><ScanLine size={32} /></div><h2>Start with a problem.</h2><p>Drop a screenshot. Find the clever route.</p><button className="primary-button" onClick={() => input.current?.click()}><Plus size={16} />Upload a problem</button><small>PNG, JPG, WebP · up to 10 MB</small><button className="sample-link" onClick={() => setPhase('ready')}>Or try the sample problem <ArrowRight size={15} /></button></div> : <>
                <div className="problem-sheet"><div className="problem-sheet-top"><span><FileImage size={12} />{upload ? 'your-problem.png' : 'sat-practice-04.png'}</span><div><button title="Replace image" aria-label="Replace problem image" onClick={() => input.current?.click()}><ArrowDownToLine size={13} /></button><button title="Remove image" aria-label="Remove problem image" onClick={newProblem}><X size={13} /></button></div></div><img src={upload || '/images/sat-problem.svg'} alt="f(x) = (a − 6)|x − b| + 3. The graph passes through (5, 3), and f(8) > 3. Which could be a + b? A: 5, B: 8, C: 11, D: 14." className="problem-image" />{upload && <p className="demo-note">Your image is previewed only. The demo solves the sample SAT problem.</p>}</div>
                {phase === 'ready' && <button className="primary-button solve-button" onClick={solve}>Find the simplest route <ArrowRight size={16} /></button>}
                {phase === 'solving' && <div className="solving-state" aria-live="polite"><div className="eyebrow">A LITTLE THINKING. A LOT LESS WORK.</div><h2>Finding your shortcut.</h2>{stages.map((s, i) => <div key={s} className={i <= stage ? 'solve-stage reached' : 'solve-stage'}><span>{i < stage ? <Check size={13} /> : <span className={i === stage ? 'stage-dot pulsing' : 'stage-dot'} />}</span>{s}</div>)}</div>}
                {phase === 'solved' && <Solution method={method} setMethod={m => { setMethod(m); setActive(null) }} active={active} setActive={setActive} saved={saved} onSave={() => { setSaved(!saved); setNotice(saved ? 'Removed from saved questions' : 'Question saved to your collection') }} onExplain={openTutor} onPractice={() => { setPractice(true); setPracticeAnswer(null) }} />}
              </>}
              <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Upload problem image" onChange={e => { receiveFile(e.target.files?.[0]); e.target.value = '' }} />
            </section>
            <section className="workspace-panel" aria-label="Calculator workspace"><div className="panel-label"><span><Command size={15} />CALCULATOR WORKSPACE</span><span className="synced"><span />{phase === 'solved' ? 'Linked to your solution' : 'Ready when you are'}</span></div><Calculator method={method} active={active} setActive={setActive} solved={phase === 'solved'} onExplain={openTutor} /><div className="workspace-tip"><span className="link-glyph">↔</span><span>Two sides. One thought.<small>Hover a step to find it in the calculator.</small></span><span className="prototype-label">INTERACTIVE PREVIEW</span></div></section>
          </main>
          <footer className="app-footer"><span><span className="footer-dot" />Built for the way you think.</span><span>Less algebra. More aha.</span><span>DESMO / WORKSPACE 01</span></footer>
        </>}
      </div>
      {tutor !== null && <aside className="tutor-panel" aria-label="Contextual explanation"><div className="tutor-top"><span><Lightbulb size={16} />A CLOSER LOOK</span><button aria-label="Close explanation" onClick={() => setTutor(null)}><X size={18} /></button></div><div className="tutor-content"><span className="eyebrow">FROM STEP {tutor === 0 ? '01' : '02'}</span><div className="tutor-equation math">{tutor === 0 ? 'A = [5, 8, 11, 14]' : 'A[A − 5 > 6]'}</div><h2>{tutor === 0 ? 'Why make a list?' : 'What do the brackets do?'}</h2><p>{tutor === 0 ? 'A list lets you test every answer choice at once. A is just a name for our four possible values of a + b.' : 'The outer brackets filter your list. Desmos keeps only the values of A that make the condition inside true.'}</p><p>{tutor === 0 ? 'Instead of substituting four times, we can ask one question about the entire list.' : 'We know b = 5 and a > 6. Since A represents a + b, subtracting 5 gives a. Only 14 − 5 > 6, so only 14 survives.'}</p><button className="tutor-action" onClick={() => setExample(!example)}><Plus size={15} />{example ? 'Hide tiny example' : 'Show a tiny example'}<ChevronRight size={15} /></button>{example && <div className="tiny-example"><span className="math">L = [2, 4, 6]</span><span className="math">L[L &gt; 3] → [4, 6]</span><p>Keep the numbers greater than 3. Same idea, smaller numbers.</p></div>}<button className="tutor-action" onClick={() => { setPractice(true); setPracticeAnswer(null) }}><ScanLine size={15} />Give me one practice problem<ChevronRight size={15} /></button><button className={`tutor-save ${trickSaved ? 'is-saved' : ''}`} onClick={() => { setTrickSaved(!trickSaved); setNotice(trickSaved ? 'Trick removed' : 'List filtering saved to your tricks') }}>{trickSaved ? <Check size={15} /> : <Bookmark size={15} />}{trickSaved ? 'Trick saved' : 'Save this trick'}</button></div><div className="tutor-bottom">Understanding beats memorizing.</div></aside>}
      {practice && <div className="practice-backdrop" onClick={() => setPractice(false)}><section className="practice-dialog" role="dialog" aria-modal="true" aria-labelledby="practice-title" onClick={e => e.stopPropagation()}><div className="tutor-top"><span><ScanLine size={16} />YOUR TURN</span><button autoFocus aria-label="Close practice" onClick={() => setPractice(false)}><X size={18} /></button></div><div className="practice-content"><div className="eyebrow">SAME TRICK. NEW PROBLEM.</div><h2 id="practice-title">Put the shortcut to work.</h2><p className="math">g(x) = (a − 4)|x − b| + 2</p><p>The graph passes through (3, 2), and g(6) &gt; 2. Which could be a + b?</p><div className="practice-choices">{[3, 5, 7, 10].map((n, i) => <button key={n} className={practiceAnswer === n ? 'chosen' : ''} onClick={() => setPracticeAnswer(n)}>{'ABCD'[i]}<strong>{n}</strong></button>)}</div>{practiceAnswer !== null && <div className="practice-feedback" role="status">{practiceAnswer === 10 ? 'Exactly. b = 3 and a > 4, so a + b > 7. Only 10 works.' : 'Not quite. The vertex gives b = 3. The graph opens upward, so a > 4. Try a sum greater than 7.'}</div>}<small>Mock practice · your progress is not stored</small></div></section></div>}
      {notice && <div className="notice" role="status"><Check size={15} />{notice}</div>}
    </div>
  )
}
