"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { Check, ChevronRight, Monitor, Moon, RotateCcw, SlidersHorizontal, Sun, X } from "lucide-react";
import { PALETTES } from "@/lib/appearance";
import { useAppearance } from "./appearance-provider";
import { useTheme } from "./theme-provider";
import styles from "./appearance-studio.module.css";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const PREFERENCE_GROUPS = [
  { key: "text", label: "Typography", options: ["Modern", "Editorial", "Technical"] },
  { key: "button", label: "Buttons", options: ["Solid", "Outline", "Raised"] },
  { key: "corners", label: "Corners", options: ["Crisp", "Soft", "Round"] },
] as const;

const noop = () => () => {};

export function AppearanceThemeToggle({ className = "", labels = false }: { className?: string; labels?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  return (
    <div role="group" aria-label="Color mode" className={[styles.themeToggle, labels ? styles.labeledToggle : "", className].join(" ")}>
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mounted && theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
          className={styles.themeOption}
        >
          <Icon size={16} aria-hidden="true" />
          {labels && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}

export function AppearanceStudio({ settings = false }: { settings?: boolean }) {
  const { preferences, setPreferences, reset } = useAppearance();
  const { setTheme, resolvedTheme } = useTheme();
  const dialog = useRef<HTMLDialogElement>(null);
  const instanceId = useId();
  const titleId = instanceId + "-appearance-title";
  const palette = PALETTES[preferences.palette];

  return (
    <>
      <button
        type="button"
        title={settings ? "Customize appearance" : "Appearance settings"}
        aria-label={settings ? undefined : "Appearance settings"}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={settings ? styles.settingsTrigger : styles.iconTrigger}
      >
        {settings ? (
          <>
            <span className={styles.triggerSwatch} style={{ background: palette[resolvedTheme][5] }} aria-hidden="true" />
            <span className={styles.triggerText}><strong>{palette.name}</strong><span>{preferences.text} type · {preferences.button} buttons · {preferences.corners} corners</span></span>
            <span className={styles.triggerAction}>Customize <ChevronRight size={16} aria-hidden="true" /></span>
          </>
        ) : <SlidersHorizontal size={17} aria-hidden="true" />}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className={styles.dialog + " appearance-dialog"}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <header className={styles.header}>
          <div><h2 id={titleId}>Appearance</h2><p>Choose how your workspace looks</p></div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close appearance settings" className={styles.closeButton}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.body}>
          <div className={styles.controls}>
            <section className={styles.modeSection} aria-labelledby={instanceId + "-mode"}>
              <h3 id={instanceId + "-mode"}>Color mode</h3>
              <AppearanceThemeToggle labels />
            </section>
            <section aria-labelledby={instanceId + "-palette"}>
              <h3 id={instanceId + "-palette"}>Palette</h3>
              <div className={styles.palettes}>
                {PALETTES.map((entry, index) => (
                  <button
                    key={entry.name}
                    type="button"
                    aria-pressed={preferences.palette === index}
                    onClick={() => setPreferences({ ...preferences, palette: index })}
                    className={styles.palette}
                  >
                    <span className={styles.swatches} aria-hidden="true">
                      {entry[resolvedTheme].filter((_, colorIndex) => [0, 2, 4, 5].includes(colorIndex)).map((color) => <span key={color} style={{ background: color }} />)}
                    </span>
                    <span className={styles.paletteName}>{entry.name}{preferences.palette === index && <Check size={15} aria-hidden="true" />}</span>
                    <span className={styles.paletteNote}>{entry.note}</span>
                  </button>
                ))}
              </div>
            </section>
            <div className={styles.options}>
              {PREFERENCE_GROUPS.map((group) => (
                <fieldset key={group.key}>
                  <legend>{group.label}</legend>
                  <div className={styles.optionGroup}>
                    {group.options.map((option) => (
                      <label key={option} className={styles.option}>
                        <input
                          type="radio"
                          name={instanceId + "-" + group.key}
                          checked={preferences[group.key] === option}
                          onChange={() => setPreferences({ ...preferences, [group.key]: option })}
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>
          <aside className={styles.previewColumn} aria-label="Workspace preview">
            <h3>Workspace preview</h3>
            <div className={styles.preview}>
              <div className={styles.previewBar}><span>Solver</span><SlidersHorizontal size={14} aria-hidden="true" /></div>
              <div className={styles.previewContent}>
                <span className={styles.previewLabel}>Question</span>
                <p className={styles.previewQuestion}>Solve for x</p>
                <div className={styles.equation}>2x + 6 = 14</div>
                <div className={styles.previewAnswer}><span>Answer</span><strong>x = 4</strong></div>
                <span className={styles.previewLabel}>In Desmos</span>
                <div className={styles.previewLine}><span>1</span><code>2x + 6 = 14</code></div>
                <p className={styles.previewExplanation}>Read the x-coordinate of the vertical line</p>
              </div>
            </div>
            <p className={styles.sessionNote}>Appearance changes apply immediately and last for this session</p>
          </aside>
        </div>
        <footer className={styles.footer}>
          <button type="button" onClick={() => { reset(); setTheme("light"); }} className={styles.resetButton}><RotateCcw size={14} aria-hidden="true" />Reset to defaults</button>
          <button type="button" onClick={() => dialog.current?.close()} className={styles.doneButton} data-primary-button>Done</button>
        </footer>
      </dialog>
    </>
  );
}
