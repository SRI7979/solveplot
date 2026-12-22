"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import styles from "./study-menu.module.css";

type Option = { icon: LucideIcon; value: string; label?: string };

/** A shared menu for history and question filters, with one visible focus target. */
export default function StudyMenu({
  label,
  displayLabel = label,
  icon,
  value,
  selectedValues,
  options,
  onSelect,
}: {
  label: string;
  displayLabel?: string;
  icon?: ReactNode;
  value: string;
  selectedValues?: readonly string[];
  options: Option[];
  onSelect: (value: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState({ offset: 0, above: false, maxHeight: 320 });
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const initialFocus = useRef(0);

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  function show(last = false) {
    const rect = trigger.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom - 24;
      const above = rect.top - 76;
      const openAbove = below < Math.min(options.length * 44 + 48, 220) && above > below;
      setPlacement({
        offset: Math.max(16 - rect.left, Math.min(0, rect.width - 240)),
        above: openAbove,
        maxHeight: Math.max(80, openAbove ? above : below),
      });
    }
    initialFocus.current = last
      ? options.length - 1
      : Math.max(
          0,
          options.findIndex((option) => option.value === value),
        );
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    items.current[initialFocus.current]?.focus({ preventScroll: true });
    function dismiss(event: PointerEvent | FocusEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    }
    const onResize = () => setOpen(false);
    const onScroll = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (rect && (rect.bottom < 0 || rect.top > window.innerHeight)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const current = items.current.findIndex((item) => item === document.activeElement);
    let next = current;
    if (event.key === "ArrowDown") next = (current + 1) % options.length;
    else if (event.key === "ArrowUp") next = (current - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    } else if (event.key === "Tab") {
      close(true);
      return;
    } else if (
      event.key.length === 1 &&
      /\S/.test(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const match = options.findIndex(
        (option, index) =>
          index > current && (option.label ?? option.value).toLowerCase().startsWith(event.key.toLowerCase()),
      );
      next =
        match >= 0
          ? match
          : options.findIndex((option) =>
              (option.label ?? option.value).toLowerCase().startsWith(event.key.toLowerCase()),
            );
      if (next < 0) return;
    } else return;
    event.preventDefault();
    items.current[next]?.focus();
  }

  function choose(option: Option) {
    onSelect(option.value);
    if (!selectedValues) close(true);
  }

  return (
    <div ref={wrapper} className={styles.wrapper}>
      <button
        ref={trigger}
        type="button"
        id={`${id}-trigger`}
        className={styles.trigger}
        aria-label={`${label}: ${options.find((option) => option.value === value)?.label ?? value}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show(event.key === "ArrowUp");
          }
        }}
      >
        {icon}
        <span>{displayLabel}</span>
        <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          data-flyout="options"
          aria-labelledby={`${id}-trigger`}
          className={styles.menu}
          data-above={placement.above}
          style={{ left: placement.offset, maxHeight: placement.maxHeight }}
          onKeyDown={navigate}
        >
          {options.map((option, index) => {
            const Icon = option.icon;
            const selected = selectedValues ? selectedValues.includes(option.value) : option.value === value;
            const content = (
              <>
                <span className={styles.optionIcon}>
                  <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className={styles.optionLabel}>{option.label ?? option.value}</span>
                {selected && <Check size={17} aria-hidden="true" />}
              </>
            );
            const common = { className: styles.option, tabIndex: -1, onClick: () => choose(option) };
            return (
              <button
                key={option.value}
                type="button"
                role={selectedValues ? "menuitemcheckbox" : "menuitemradio"}
                aria-checked={selected}
                ref={(node) => {
                  items.current[index] = node;
                }}
                {...common}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
