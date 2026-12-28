import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CURSOR_IDS, DEFAULT_CURSOR, DEFAULT_TRAIL, cursorToken } from "@/lib/cursors";
import { NAME_KEY, cleanName } from "@/lib/person";
import { ALL_SOUNDS, SOUND_KEY, parseSounds } from "@/lib/sound-settings";
import { setSounds } from "@/lib/system-sounds";
import { readStoredBool, readStoredString, writeStoredBool, writeStoredString } from "@/lib/storage";
import { useAppearanceState } from "@/hooks/useAppearanceState";
import { useProgramOrderState } from "@/hooks/useProgramOrderState";

const KEY_CURSOR = "sparetime.cursor";
const KEY_TRAIL = "sparetime.cursor-trail";
const KEY_SOUNDS = "sparetime.system-sounds";

const PreferencesContext = createContext(null);

/**
 * Desktop preferences saved in this browser: the person's name, the cursor choice, the pointer
 * trail, what may be heard, the appearance and the Program Library order. Cursor and appearance
 * are applied on <html>, so the entrance, the environment, programs, system
 * pages and portaled menus all follow them.
 */
export function PreferencesProvider({ children }) {
  const [cursor, setCursorState] = useState(DEFAULT_CURSOR);
  const [trail, setTrailState] = useState(DEFAULT_TRAIL);
  const [systemSounds, setSoundsState] = useState(true);
  const [soundChoices, setChoicesState] = useState(ALL_SOUNDS);
  const [name, setNameState] = useState("");

  useEffect(() => {
    const stored = readStoredString(KEY_CURSOR);
    if (CURSOR_IDS.includes(stored)) setCursorState(stored);
    setTrailState(readStoredBool(KEY_TRAIL) ?? DEFAULT_TRAIL);
    setSoundsState(readStoredBool(KEY_SOUNDS) !== false);
    setChoicesState(parseSounds(readStoredString(SOUND_KEY)));
    setNameState(cleanName(readStoredString(NAME_KEY)));
  }, []);

  useEffect(() => setSounds({ on: systemSounds, ...soundChoices }), [systemSounds, soundChoices]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.stCursor = cursor;
    const token = cursorToken(cursor);
    if (token) root.style.setProperty("--st-cursor", token);
    else root.style.removeProperty("--st-cursor");
  }, [cursor]);

  const [saveFailed, setSaveFailed] = useState(false);

  // Phase 1E: appearance (light, dark, system) and the Program Library order.
  const { appearance, resolvedAppearance, setAppearance } = useAppearanceState(setSaveFailed);
  const { programOrder, saveProgramOrder, restoreProgramOrder } = useProgramOrderState(setSaveFailed);

  const setCursor = useCallback((id) => {
    if (!CURSOR_IDS.includes(id)) return;
    setCursorState(id);
    setSaveFailed(!writeStoredString(KEY_CURSOR, id));
  }, []);

  const setTrail = useCallback((on) => {
    setTrailState(on === true);
    setSaveFailed(!writeStoredBool(KEY_TRAIL, on === true));
  }, []);

  const setSystemSounds = useCallback((on) => {
    setSoundsState(on === true);
    setSaveFailed(!writeStoredBool(KEY_SOUNDS, on === true));
  }, []);

  const setSoundChoice = useCallback((choice) => {
    const next = { ...soundChoices, ...choice };
    setChoicesState(next);
    setSaveFailed(!writeStoredString(SOUND_KEY, JSON.stringify(next)));
  }, [soundChoices]);

  const setName = useCallback((raw) => {
    const next = cleanName(raw);
    setNameState(next);
    setSaveFailed(!writeStoredString(NAME_KEY, next || null));
  }, []);

  // Clears only these two preference keys; notes, drawings and accounts are untouched.
  const restoreDefaults = useCallback(() => {
    setCursorState(DEFAULT_CURSOR);
    setTrailState(DEFAULT_TRAIL);
    const cursorCleared = writeStoredString(KEY_CURSOR, null);
    const trailCleared = writeStoredString(KEY_TRAIL, null);
    setSaveFailed(!(cursorCleared && trailCleared));
  }, []);

  const value = useMemo(
    () => ({
      cursor,
      trail,
      systemSounds,
      soundChoices,
      name,
      saveFailed,
      setCursor,
      setTrail,
      setSystemSounds,
      setSoundChoice,
      setName,
      restoreDefaults,
      appearance,
      resolvedAppearance,
      setAppearance,
      programOrder,
      saveProgramOrder,
      restoreProgramOrder,
    }),
    [cursor, trail, systemSounds, soundChoices, name, saveFailed, setCursor, setTrail, setSystemSounds, setSoundChoice, setName, restoreDefaults, appearance, resolvedAppearance, setAppearance, programOrder, saveProgramOrder, restoreProgramOrder],
  );
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}