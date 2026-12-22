"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, FileText, ImageIcon, List, ScanLine, Upload } from "lucide-react";
import { CalculatorVerificationProvider } from "@/components/calculator-verification";
import DesmosCalculator from "@learn/components/desmos-calculator";
import MathText from "@/components/math-text";
import SolutionExplanation from "@learn/components/solution-explanation";
import { useSolverSplit } from "@/components/use-solver-split";
import { isNewProblemShortcut, NEW_PROBLEM_EVENT, SHOW_CALCULATOR_EVENT } from "@/lib/workspace-events";
import { useMockWorkspace, SAMPLE_PROBLEMS, type MockProblem } from "@learn/mock/workspace-store";
import styles from "./page.module.css";
import mock from "./preview-workspace.module.css";

export default function SolverWorkspace({ savedProblemId }: { savedProblemId?: string }) {
  const workspace = useMockWorkspace();
  const router = useRouter();
  const saved = savedProblemId ? workspace.problems.find(p => p.id === savedProblemId) : null;
  const [selected, setSelected] = useState<MockProblem | null>(null);
  const [inputMode, setInputMode] = useState<"image" | "text">("image");
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ name: string; url: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [originalOpen, setOriginalOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"solution" | "calculator">("solution");
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const imageInput = useRef<HTMLInputElement>(null);
  const imageUrl = useRef<string | null>(null);
  const { containerRef, split, isDragging, separatorProps } = useSolverSplit();
  const problem = saved ?? selected;
  const solution = problem?.solution;
  const hasInput = inputMode === "image" ? Boolean(image) : Boolean(text.trim());

  const reset = useCallback(() => { setSelected(null); setText(""); setImage(null); setError(null); setOriginalOpen(false); setMobilePanel("solution"); setRevision(v => v + 1); if (imageUrl.current) URL.revokeObjectURL(imageUrl.current); imageUrl.current = null; }, []);
  const selectFile = useCallback((file: File) => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Choose a PNG, JPG, or WebP image."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Choose an image smaller than 8 MB."); return; }
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = URL.createObjectURL(file);
    setImage({ name: file.name, url: imageUrl.current }); setError(null); setInputMode("image");
  }, []);
  useEffect(() => {
    const onNew = () => { if (savedProblemId) router.push("/solve?new=1"); else reset(); };
    const key = (e: KeyboardEvent) => { if (isNewProblemShortcut(e)) { e.preventDefault(); onNew(); } };
    const show = () => setMobilePanel("calculator");
    const paste = (e: ClipboardEvent) => { const file = Array.from(e.clipboardData?.files ?? []).find(item => item.type.startsWith("image/")); if (file && !problem) { e.preventDefault(); selectFile(file); } };
    window.addEventListener(NEW_PROBLEM_EVENT, onNew); window.addEventListener(SHOW_CALCULATOR_EVENT, show); window.addEventListener("keydown", key); window.addEventListener("paste", paste);
    return () => { window.removeEventListener(NEW_PROBLEM_EVENT, onNew); window.removeEventListener(SHOW_CALCULATOR_EVENT, show); window.removeEventListener("keydown", key); window.removeEventListener("paste", paste); };
  }, [problem, reset, router, savedProblemId, selectFile]);
  useEffect(() => () => { if (imageUrl.current) URL.revokeObjectURL(imageUrl.current); }, []);
  function loadSample(id = "sample-regression") { const sample = SAMPLE_PROBLEMS.find(item => item.id === id)!; workspace.saveProblem(sample); setSelected(sample); setRevision(v => v + 1); setMobilePanel("solution"); }

  if (savedProblemId && !saved) return <section className={mock.missing}><h1>This problem was removed</h1><p>Pick another saved question or start a new problem.</p><Link href="/history" className="primaryButton">Back to history<ArrowRight size={16} /></Link></section>;

  return <div className={mock.root}>
    <div className={styles.mobilePanels} data-workspace-panels><div className="segmentedControl workspacePanelSwitch" role="tablist" aria-label="Workspace panels">{(["solution", "calculator"] as const).map(panel => <button key={panel} type="button" role="tab" className="choiceControl" aria-selected={mobilePanel === panel} aria-controls={panel === "solution" ? "question-panel" : "calculator-panel"} onClick={() => setMobilePanel(panel)}>{panel === "solution" ? <List size={18} /> : <ScanLine size={18} />}{panel === "solution" ? "Steps" : "Calculator"}</button>)}</div></div>
    <CalculatorVerificationProvider><div className={styles.workspace} ref={node => { containerRef.current = node; }} data-mobile-panel={mobilePanel} data-empty={!solution || undefined} data-dragging={isDragging} style={{ "--solution-width": `${split}%` } as CSSProperties}>
      <div className={styles.questionSolutionPanel} id="question-panel" aria-label="Guided solution">
        {savedProblemId && <Link href="/history" className={`${styles.originalToggle} textControl`}>← History</Link>}
        <section className={styles.uploadCard} aria-labelledby="upload-title">
          <input ref={imageInput} className={styles.srOnly} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload question image" onChange={e => { const file = e.currentTarget.files?.[0]; if (file) selectFile(file); e.currentTarget.value = ""; }} />
          {solution ? <>
            <div className={styles.summaryHeading}><h2 id="upload-title">{savedProblemId ? "Your saved problem" : "Your problem"}</h2>{savedProblemId ? <Link href="/solve?new=1" className="outlinedControl">Replace<ArrowUpRight size={14} /></Link> : <button type="button" className="outlinedControl" onClick={() => { setSelected(null); setRevision(v => v + 1); }}>Replace<ArrowUpRight size={14} /></button>}</div>
            <div className={styles.compactQuestion}><MathText>{solution.question}</MathText></div>
            <button type="button" className={`${styles.originalToggle} textControl`} aria-expanded={originalOpen} onClick={() => setOriginalOpen(v => !v)}><FileText size={15} />{originalOpen ? "Hide original question" : "View original question"}<ChevronDown size={15} /></button>
            {originalOpen && <pre className={styles.originalText}>{solution.question}</pre>}
            <p className={mock.sampleNotice}>Sample question and solution</p>
          </> : <>
            <header className={styles.uploadHeading}><h2 id="upload-title">New problem</h2><p>Upload a screenshot or type your question.</p></header>
            <div className={`${styles.inputModes} segmentedControl`} role="group" aria-label="Problem input type"><button type="button" className="choiceControl" aria-pressed={inputMode === "image"} onClick={() => setInputMode("image")}><ImageIcon size={16} />Image</button><button type="button" className="choiceControl" aria-pressed={inputMode === "text"} onClick={() => setInputMode("text")}><FileText size={16} />Type a problem</button></div>
            {inputMode === "text" ? <div className={styles.textEntry}><label htmlFor="problem-text">Your question</label><textarea id="problem-text" className={`${styles.problemText} appField`} value={text} maxLength={6000} rows={8} spellCheck={false} placeholder={"Example: A quadratic function f has values f(1) = 8, f(2) = 15, and f(4) = 35. What is f(10)?"} onChange={e => setText(e.target.value)} onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && hasInput) { e.preventDefault(); loadSample(); } }} /><div className={styles.textEntryHelp}><p>Include any answer choices. Use ^ for powers, like x^2.</p><span>{text.length.toLocaleString()} / 6,000</span></div></div> : <div className={`${styles.uploadZone} ${image ? styles.hasImage : ""} ${dragging ? styles.dragging : ""}`} tabIndex={0} role="group" aria-label="Question image upload" onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) selectFile(e.dataTransfer.files[0]); }}>
              {image ? <><Image src={image.url} width={900} height={600} unoptimized alt="Your uploaded math question" className={styles.preview} /><div className={styles.fileDetails}><span>{image.name}</span><button type="button" className="textControl dangerControl" onClick={() => { setImage(null); if (imageUrl.current) URL.revokeObjectURL(imageUrl.current); imageUrl.current = null; }}>Remove</button></div></> : <><span className={styles.uploadIcon}><Upload size={27} strokeWidth={1.8} /></span><strong>Drop your question here</strong><p>A clear screenshot works best.</p></>}
              <button type="button" className="secondaryButton" onClick={() => imageInput.current?.click()}><ImageIcon size={17} />{image ? "Replace image" : "Choose image"}</button><small>PNG, JPG, or WebP · up to 8 MB</small><small>Paste an image with ⌘V or Ctrl+V</small>
            </div>}
            {(inputMode === "text" || image) && <><button type="button" className={`${styles.solveButton} primaryButton`} disabled={!hasInput} onClick={() => loadSample()}>Solve<ArrowRight size={18} /></button><p className={mock.sampleNotice}>This preview shows a sample solution. Your question stays on this device.</p></>}
            {!hasInput && <section className={styles.sampleSection}><div><h3>Try a sample question</h3><p>Explore how a Desmos method works.</p></div><button type="button" className="primaryButton" onClick={() => loadSample()}>Use sample<ArrowRight size={18} /></button></section>}
          </>}
          {error && <p className={styles.error} role="alert">{error}</p>}
        </section>
        {solution && problem && <><hr className={styles.problemDivider} aria-label="Problem and solution" /><h2 className={styles.solutionLabel}>Your solution</h2><SolutionExplanation key={problem.id} solution={solution} tutorSource={{ kind: "history", problemId: problem.id }} onShowCalculator={() => setMobilePanel("calculator")} /><p className={styles.savedNotice}>Saved to <Link href={`/history/${problem.id}`}>your history</Link></p>{savedProblemId && <button type="button" className="textControl dangerControl" onClick={() => workspace.removeProblem(problem.id)}>Remove from history</button>}</>}
      </div>
      <div className={styles.paneDivider} {...separatorProps}><span aria-hidden="true" /></div>
      <section className={styles.calculatorCard} id="calculator-panel" aria-label="Desmos calculator"><DesmosCalculator expressions={solution?.expressions ?? []} bounds={solution?.graphBounds ?? null} answerState={solution?.answerState ?? null} revision={revision} /></section>
    </div></CalculatorVerificationProvider>
  </div>;
}
