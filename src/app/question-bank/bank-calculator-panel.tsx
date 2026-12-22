"use client";

import { Check, Expand, GripHorizontal, Maximize2, Minus, PanelRightOpen, PanelsLeftBottom, PictureInPicture2, Shrink, X } from "lucide-react";
import { calculatorDockTarget, calculatorDockWidth, type CalculatorDock } from "@/lib/calculator-layout";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import styles from "./bank-calculator-panel.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  dock: CalculatorDock;
  onDockChange: (dock: CalculatorDock) => void;
  onDockWidthChange: (width: number) => void;
};

type Position = { x: number; y: number };
type Dimensions = { width: number; height: number };
type Viewport = { left: number; top: number; width: number; height: number };

const GUTTER = 12;

/** Mirrors the light Desmos canvas without adding nonfunctional controls. */
export function BankCalculatorSkeleton({ withControls = false }: { withControls?: boolean }) {
  return (
    <div className={styles.skeleton} role="status" aria-busy="true" data-bank-calculator-skeleton>
      <span className={styles.srOnly}>Loading graphing calculator</span>
      {withControls && (
        <div className={styles.skeletonControls} aria-hidden="true">
          <span /><i /><i />
        </div>
      )}
      <div className={styles.skeletonCanvas} aria-hidden="true">
        <div className={styles.skeletonExpressions}>
          <div className={styles.skeletonTools}><i /><i /><i /></div>
          {[0, 1, 2].map((row) => (
            <div className={styles.skeletonRow} key={row}>
              <i /><span /><span />
            </div>
          ))}
        </div>
        <div className={styles.skeletonGraph}>
          <div className={styles.skeletonZoom}><i /><i /><i /></div>
        </div>
      </div>
    </div>
  );
}

function viewportBounds(panel?: HTMLElement | null): Viewport {
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const height = viewport?.height ?? window.innerHeight;
  const footer = panel?.closest("dialog")?.querySelector<HTMLElement>("[data-bank-practice-footer]");
  const bottom = footer?.getBoundingClientRect().top;
  return {
    left: viewport?.offsetLeft ?? 0,
    top,
    width: viewport?.width ?? window.innerWidth,
    height: bottom && bottom > top ? Math.min(height, bottom - top) : height,
  };
}

function constrain(position: Position, panel: DOMRect, viewport: Viewport): Position {
  return {
    x: Math.max(viewport.left + GUTTER, Math.min(position.x, viewport.left + viewport.width - panel.width - GUTTER)),
    y: Math.max(viewport.top + GUTTER, Math.min(position.y, viewport.top + viewport.height - panel.height - GUTTER)),
  };
}

/** Keep this component mounted between openings so the student's Desmos work stays intact. */
export function BankCalculatorPanel({ open, onClose, children, dock, onDockChange, onDockWidthChange }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const layoutTriggerRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{ pointerId: number; start: Position; origin: Position } | null>(null);
  const resizeRef = useRef<{ pointerId: number; start: Position; origin: Dimensions } | null>(null);
  const [hasOpened, setHasOpened] = useState(open);
  const [collapsed, setCollapsed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dockPreview, setDockPreview] = useState<CalculatorDock>(null);
  const previewRef = useRef<CalculatorDock>(null);
  const [layoutMenu, setLayoutMenu] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(640);
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);
  const [viewport, setViewport] = useState<Viewport | null>(null);
  const contentId = useId();
  const instructionsId = useId();
  const resizeInstructionsId = useId();
  const effectiveDock = viewport && viewport.width <= 900 ? null : dock;
  const docked = Boolean(effectiveDock && !collapsed);

  // Lazy-create Desmos once, then retain the same instance through hide/restore.
  if (open && !hasOpened) setHasOpened(true);

  useEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && !panelRef.current?.contains(active)) {
      openerRef.current = active;
    }
    const panel = panelRef.current;
    return () => {
      // A hidden calculator should not retain keyboard focus. Only restore it
      // when the user was still inside the panel, not after they moved away.
      if (panel?.contains(document.activeElement) && openerRef.current?.isConnected) {
        openerRef.current.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useEffect(() => {
    if (!layoutMenu || !open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !layoutTriggerRef.current?.parentElement?.contains(event.target)) {
        setLayoutMenu(false);
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [layoutMenu, open]);

  const clampPosition = useCallback(() => {
    const panel = panelRef.current;
    if (!panel || panel.hidden) return;
    const visible = viewportBounds(panel);
    const bounds = panel.getBoundingClientRect();
    setMeasuredWidth(Math.round(bounds.width));
    setViewport((previous) =>
      previous?.left === visible.left && previous?.top === visible.top &&
      previous?.width === visible.width && previous?.height === visible.height
        ? previous
        : visible,
    );
    if (docked) return;
    setPosition((previous) => {
      const next = constrain(previous ?? {
        x: visible.left + visible.width - bounds.width - GUTTER,
        y: visible.top + (visible.width <= 640
          ? Math.max(GUTTER, visible.height - bounds.height - GUTTER)
          : Math.min(108, Math.max(GUTTER, visible.height - bounds.height - GUTTER))),
      }, bounds, visible);
      return previous?.x === next.x && previous?.y === next.y ? previous : next;
    });
  }, [docked]);

  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(clampPosition);
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (panelRef.current) observer.observe(panelRef.current);
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
    };
  }, [open, collapsed, clampPosition]);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || dragRef.current || !panelRef.current) return;
    const bounds = panelRef.current.getBoundingClientRect();
    let origin = { x: bounds.left, y: bounds.top };
    if (docked) {
      const width = dimensions?.width ?? 640;
      origin = { x: Math.max(GUTTER, event.clientX - width / 2), y: Math.max(GUTTER, event.clientY - 24) };
      setPosition(origin);
      onDockChange(null);
    }
    dragRef.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    event.preventDefault();
    setDragging(true);
    setLayoutMenu(false);
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId || !panelRef.current) return;
    setPosition(constrain({
      x: active.origin.x + event.clientX - active.start.x,
      y: active.origin.y + event.clientY - active.start.y,
    }, panelRef.current.getBoundingClientRect(), viewportBounds(panelRef.current)));
    const target = calculatorDockTarget(event.clientX, window.innerWidth);
    previewRef.current = target;
    setDockPreview(target);
  }

  function stopDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.type === "pointerup" && previewRef.current) {
      onDockChange(previewRef.current);
      setCollapsed(false);
    }
    previewRef.current = null;
    setDockPreview(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const offsets: Record<string, Position> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const offset = offsets[event.key];
    if (!offset || !panelRef.current) return;
    event.preventDefault();
    const bounds = panelRef.current.getBoundingClientRect();
    const distance = event.shiftKey ? 40 : 12;
    setPosition(constrain({
      x: bounds.left + offset.x * distance,
      y: bounds.top + offset.y * distance,
    }, bounds, viewportBounds(panelRef.current)));
  }

  function resizeTo(width: number, height: number) {
    const panel = panelRef.current;
    if (!panel) return;
    const bounds = panel.getBoundingClientRect();
    const visible = viewportBounds(panel);
    const maxWidth = Math.max(1, visible.left + visible.width - bounds.left - GUTTER);
    const maxHeight = Math.max(1, visible.top + visible.height - bounds.top - GUTTER);
    setDimensions({
      width: Math.max(Math.min(320, maxWidth), Math.min(width, maxWidth)),
      height: Math.max(Math.min(220, maxHeight), Math.min(height, maxHeight)),
    });
  }

  function dockWidth(width: number) {
    onDockWidthChange(calculatorDockWidth(width, window.innerWidth));
  }

  function startResize(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || !panelRef.current) return;
    const bounds = panelRef.current.getBoundingClientRect();
    resizeRef.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: { width: bounds.width, height: bounds.height },
    };
    setPosition({ x: bounds.left, y: bounds.top });
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    event.preventDefault();
  }

  function resize(event: PointerEvent<HTMLButtonElement>) {
    const active = resizeRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    resizeTo(active.origin.width + event.clientX - active.start.x, active.origin.height + event.clientY - active.start.y);
  }

  function stopResize(event: PointerEvent<HTMLButtonElement>) {
    if (resizeRef.current?.pointerId !== event.pointerId) return;
    resizeRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (!panelRef.current || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const bounds = panelRef.current.getBoundingClientRect();
    const distance = event.shiftKey ? 40 : 12;
    resizeTo(bounds.width + (event.key === "ArrowRight" ? distance : event.key === "ArrowLeft" ? -distance : 0),
      bounds.height + (event.key === "ArrowDown" ? distance : event.key === "ArrowUp" ? -distance : 0));
  }

  function close() {
    setLayoutMenu(false);
    if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    onClose();
  }

  const panelStyle: CSSProperties = {
    ...(!docked && position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : {}),
    ...(!docked && !collapsed && dimensions ? { width: dimensions.width, height: dimensions.height } : {}),
    ...(viewport ? {
      "--panel-viewport-width": `${viewport.width}px`,
      "--panel-viewport-height": `${viewport.height}px`,
    } as CSSProperties : {}),
  };

  return (<>
    {dragging && dockPreview && <div className={styles.dockPreview} data-side={dockPreview} aria-hidden="true"><span>Dock calculator {dockPreview}</span></div>}
    <aside
      ref={panelRef}
      className={styles.panel}
      style={panelStyle}
      hidden={!open}
      data-collapsed={collapsed}
      data-dragging={dragging}
      data-dock={docked ? effectiveDock : undefined}
      data-bank-calculator-panel
      aria-label="Practice calculator"
    >
      <div className={styles.header}>
        <button
          type="button"
          className={styles.dragHandle}
          aria-label="Move calculator"
          aria-describedby={instructionsId}
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          onLostPointerCapture={stopDrag}
          onKeyDown={moveWithKeyboard}
        >
          <GripHorizontal size={18} aria-hidden="true" />
          <span>Graphing calculator</span>
        </button>
        <span id={instructionsId} className={styles.srOnly}>Drag to move, or use the arrow keys. Hold Shift to move farther.</span>
        <div className={styles.actions}>
          <div className={styles.layoutControl}>
            <button ref={layoutTriggerRef} type="button" className={styles.iconButton} aria-label="Calculator layout" aria-expanded={layoutMenu}
              onKeyDown={event => {
                if (layoutMenu && event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setLayoutMenu(false);
                }
              }} onClick={() => setLayoutMenu(value => !value)}><PanelsLeftBottom size={18} /></button>
            {layoutMenu && <div className={styles.layoutMenu} data-flyout="calculator" role="group" aria-label="Calculator layout options" onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setLayoutMenu(false); layoutTriggerRef.current?.focus(); } }}>
              <button type="button" aria-pressed={!docked} onClick={() => { onDockChange(null); setLayoutMenu(false); layoutTriggerRef.current?.focus(); }}><span className={styles.layoutIcon}><PictureInPicture2 size={18} strokeWidth={1.8} aria-hidden="true" /></span><span>Floating</span>{!docked && <Check size={16} aria-hidden="true" />}</button>
              <button type="button" aria-pressed={docked} disabled={(viewport?.width ?? 0) <= 900} onClick={() => { onDockChange("right"); setCollapsed(false); setLayoutMenu(false); layoutTriggerRef.current?.focus(); }}><span className={styles.layoutIcon}><PanelRightOpen size={18} strokeWidth={1.8} aria-hidden="true" /></span><span>Dock right</span>{docked && <Check size={16} aria-hidden="true" />}</button>
              {[-1, 1].map(direction => <button type="button" key={direction} onClick={() => {
                const box = panelRef.current?.getBoundingClientRect();
                if (box) { if (docked) dockWidth(box.width + direction * 80); else resizeTo(box.width + direction * 80, box.height + direction * 60); }
              }}><span className={styles.layoutIcon}>{direction < 0 ? <Shrink size={18} strokeWidth={1.8} aria-hidden="true" /> : <Expand size={18} strokeWidth={1.8} aria-hidden="true" />}</span><span>{direction < 0 ? "Smaller" : "Larger"}</span></button>)}
            </div>}
          </div>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={collapsed ? "Expand calculator" : "Minimize calculator"}
            title={collapsed ? "Expand calculator" : "Minimize calculator"}
            aria-expanded={!collapsed}
            aria-controls={contentId}
            onClick={() => { if (docked) onDockChange(null); setCollapsed((value) => !value); }}
          >
            {collapsed ? <Maximize2 size={18} aria-hidden="true" /> : <Minus size={19} aria-hidden="true" />}
          </button>
          <button type="button" className={styles.iconButton} aria-label="Close calculator" title="Close calculator" onClick={close}>
            <X size={19} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id={contentId} className={styles.content} hidden={collapsed} data-bank-calculator-content>
        {hasOpened ? children : null}
      </div>
      {!collapsed && !docked && <>
        <span id={resizeInstructionsId} className={styles.srOnly}>Drag the corner or use arrow keys to resize. Hold Shift for larger adjustments.</span>
        <button type="button" className={styles.resizeHandle} aria-label="Resize calculator" aria-describedby={resizeInstructionsId}
          onPointerDown={startResize} onPointerMove={resize} onPointerUp={stopResize} onPointerCancel={stopResize}
          onLostPointerCapture={stopResize} onKeyDown={resizeWithKeyboard}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 20 16-16M12 20l8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
        </button>
      </>}
      {docked && <div className={styles.dockResize} role="separator" tabIndex={0} aria-label="Resize calculator split" aria-orientation="vertical"
        aria-valuemin={320} aria-valuemax={Math.min(900, (viewport?.width ?? 1440) - 420)}
        aria-valuenow={measuredWidth}
        onPointerDown={event => { event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); resizeRef.current = { pointerId:event.pointerId,start:{x:event.clientX,y:event.clientY},origin:{width:panelRef.current!.getBoundingClientRect().width,height:0} }; }}
        onPointerMove={event => { const active = resizeRef.current; if (active?.pointerId === event.pointerId) dockWidth(active.origin.width + (event.clientX - active.start.x) * -1); }}
        onPointerUp={event => { resizeRef.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }} onLostPointerCapture={() => { resizeRef.current = null; }}
        onKeyDown={event => { if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return; event.preventDefault(); const width=panelRef.current!.getBoundingClientRect().width; dockWidth(event.key === "Home" ? 320 : event.key === "End" ? 900 : width + (event.key === "ArrowRight" ? 24 : -24) * -1); }} />}
    </aside>
  </>);
}
