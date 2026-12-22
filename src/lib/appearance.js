// Phase 1E. System appearance: one stored preference (light, dark or system)
// and one resolved appearance (light or dark) applied on <html> as
// data-appearance. No React. Invalid or missing values resolve to Light.

export const APPEARANCE_KEY = "sparetime.appearance";
export const APPEARANCES = ["light", "dark", "system"];
export const DEFAULT_APPEARANCE = "light";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** A stored value → a valid preference; anything else → Light. */
export const parseAppearance = (raw) => (APPEARANCES.includes(raw) ? raw : DEFAULT_APPEARANCE);

/** Preference + the system's dark setting → "light" or "dark". Only System follows the system. */
export const resolveAppearance = (preference, systemDark) =>
  preference === "dark" || (preference === "system" && systemDark === true) ? "dark" : "light";

/** Applies the resolved appearance to the document root. */
export function applyAppearance(root, resolved) {
  root.dataset.appearance = resolved;
  root.style.colorScheme = resolved;
}

// Runs in <head> before the first paint, so a refresh never flashes the wrong
// appearance. Same rules as above; any failure leaves Light.
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  APPEARANCE_KEY,
)});var d=p==="dark"||(p==="system"&&window.matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches);var a=d?"dark":"light";var r=document.documentElement;r.dataset.appearance=a;r.style.colorScheme=a;}catch(e){}})();`;