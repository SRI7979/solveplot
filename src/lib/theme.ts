export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME: ResolvedTheme = "dark";

export function parseTheme(value: string | null): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : DEFAULT_THEME;
}

// Apply a saved choice before paint. Storage can be disabled independently, so
// a failed session migration must not discard an existing local theme choice.
// The previous prefix remains only to migrate existing browser preferences.
export const THEME_INIT_SCRIPT = `(()=>{let value;try{for(const key of ["theme","sidebar-collapsed"]){if(localStorage.getItem("solveplot-"+key)===null){const previous=localStorage.getItem("desmo-"+key);if(previous!==null)localStorage.setItem("solveplot-"+key,previous)}}value=localStorage.getItem("solveplot-theme")}catch{}try{for(const key of ["appearance","solver:split"]){if(sessionStorage.getItem("solveplot-"+key)===null){const previous=sessionStorage.getItem("desmo-"+key);if(previous!==null)sessionStorage.setItem("solveplot-"+key,previous)}}}catch{}let theme=value==="light"||value==="dark"||value==="system"?value:${JSON.stringify(DEFAULT_THEME)};if(theme==="system"){try{theme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch{theme=${JSON.stringify(DEFAULT_THEME)}}}document.documentElement.dataset.theme=theme})()`;
