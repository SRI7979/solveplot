"use client";

import { useLayoutEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { filterIcons } from "./study-icons";
import { studyMenuPlacement } from "@/lib/study-menu-placement";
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
  const flyout = useRef<HTMLDivElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const initialFocus = useRef(0);
  const TriggerIcon = filterIcons[label];
  const menuWidth = options.some((o) => (o.label ?? o.value).length > 22) ? 320 : 256;

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }
  function show(last = false) {
    initialFocus.current = last
      ? options.length - 1
      : Math.max(
          0,
          options.findIndex((o) => o.value === value),
        );
    setOpen(true);
  }

  useLayoutEffect(() => {
    const button = trigger.current,
      menu = flyout.current;
    if (!open || !button || !menu) return;
    const pane = button.closest("main");
    // A top-layer popover preserves the current theme and DOM focus order while
    // escaping the workspace's scroll clipping and sidebar stacking context.
    menu.showPopover?.();
    function place() {
      if (!button || !menu) return;
      const rect = button.getBoundingClientRect();
      const pos = studyMenuPlacement(
        rect,
        pane?.getBoundingClientRect(),
        { width: document.documentElement.clientWidth, height: window.innerHeight },
        menuWidth,
        menu.scrollHeight + 2,
      );
      if (!pos) {
        setOpen(false);
        return;
      }
      menu.dataset.above = String(pos.up);
      menu.style.width = pos.width + "px";
      menu.style.maxHeight = pos.maxHeight + "px";
      menu.style.left = pos.left + "px";
      menu.style.top = (pos.up ? pos.edge - menu.offsetHeight : pos.edge) + "px";
    }
    place();
    const initial = items.current[initialFocus.current];
    initial?.focus({ preventScroll: true });
    if (initial && initial.offsetTop + initial.offsetHeight > menu.clientHeight)
      menu.scrollTop = initial.offsetTop - menu.clientHeight / 2;
    function dismiss(event: PointerEvent | FocusEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    }
    function reposition(event: Event) {
      if (event.target !== menu) place();
    }
    const observer = new ResizeObserver(place);
    observer.observe(button);
    observer.observe(menu);
    if (pane) observer.observe(pane);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", reposition, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", reposition, true);
      if (menu.isConnected && menu.hidePopover && menu.matches(":popover-open")) menu.hidePopover();
    };
  }, [open, menuWidth, options.length]);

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
        {icon ?? (TriggerIcon && <TriggerIcon size={16} aria-hidden />)}
        <span>{displayLabel}</span>
        <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={id}
          ref={flyout}
          popover="manual"
          role="menu"
          data-flyout="options"
          aria-labelledby={`${id}-trigger`}
          className={styles.menu}
          onKeyDown={navigate}
        >
          <div className={styles.menuTitle} aria-hidden>
            {label}
          </div>
          {options.map((option, index) => {
            const name = option.label ?? option.value;
            const Icon = filterIcons[name] ?? option.icon;
            const numeral =
              label === "Set size"
                ? parseInt(name)
                : label === "Test date" && option.value !== "custom"
                  ? Number(option.value.slice(-2))
                  : null;
            const selected = selectedValues ? selectedValues.includes(option.value) : option.value === value;
            const content = (
              <>
                <span className={styles.optionIcon}>
                  {numeral ? (
                    <span className={styles.number} aria-hidden>
                      {numeral}
                    </span>
                  ) : (
                    <Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                  )}
                </span>
                <span className={styles.optionLabel}>{option.label ?? option.value}</span>
                {selectedValues ? (
                  <span className={styles.check} aria-hidden>
                    {selected && <Check size={13} strokeWidth={2.4} />}
                  </span>
                ) : (
                  selected && <Check size={16} aria-hidden="true" />
                )}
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
