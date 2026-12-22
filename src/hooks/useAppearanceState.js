import { useCallback, useEffect, useState } from "react";
import {
  APPEARANCES,
  APPEARANCE_KEY,
  DARK_QUERY,
  DEFAULT_APPEARANCE,
  applyAppearance,
  parseAppearance,
  resolveAppearance,
} from "@/lib/appearance";
import { readStoredString, writeStoredString } from "@/lib/storage";

const systemIsDark = () => window.matchMedia?.(DARK_QUERY).matches === true;

/**
 * The appearance preference, owned by PreferencesProvider (the one place it
 * lives). The boot script in __root has already set <html> before paint; this
 * keeps it in step and only listens to the system while System is chosen.
 */
export function useAppearanceState(setSaveFailed) {
  const [choice, setChoice] = useState(null); // null until storage has been read
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const stored = parseAppearance(readStoredString(APPEARANCE_KEY));
    if (stored === "system") setSystemDark(systemIsDark());
    setChoice(stored);
  }, []);

  useEffect(() => {
    if (choice !== "system" || !window.matchMedia) return;
    const media = window.matchMedia(DARK_QUERY);
    setSystemDark(media.matches);
    const onChange = (event) => setSystemDark(event.matches);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [choice]);

  const appearance = choice ?? DEFAULT_APPEARANCE;
  const resolvedAppearance = resolveAppearance(appearance, systemDark);

  useEffect(() => {
    if (choice !== null) applyAppearance(document.documentElement, resolvedAppearance);
  }, [choice, resolvedAppearance]);

  const setAppearance = useCallback(
    (value) => {
      if (!APPEARANCES.includes(value)) return;
      if (value === "system") setSystemDark(systemIsDark());
      setChoice(value);
      setSaveFailed(!writeStoredString(APPEARANCE_KEY, value));
    },
    [setSaveFailed],
  );

  return { appearance, resolvedAppearance, setAppearance };
}