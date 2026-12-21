import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CURSOR_IDS, DEFAULT_CURSOR, cursorToken } from "@/lib/cursors";
import { readStoredBool, readStoredString, writeStoredBool, writeStoredString } from "@/lib/storage";

const KEY_CURSOR = "sparetime.cursor";
const KEY_TRAIL = "sparetime.cursor-trail";

const PreferencesContext = createContext(null);

/**
 * Desktop preferences saved in this browser: the cursor choice and the pointer
 * trail. The cursor is applied on <html>, so the entrance, the desktop, program
 * windows and portaled menus all follow it.
 */
export function PreferencesProvider({ children }) {
  const [cursor, setCursorState] = useState(DEFAULT_CURSOR);
  const [trail, setTrailState] = useState(false);

  useEffect(() => {
    const stored = readStoredString(KEY_CURSOR);
    if (CURSOR_IDS.includes(stored)) setCursorState(stored);
    setTrailState(readStoredBool(KEY_TRAIL) === true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.stCursor = cursor;
    const token = cursorToken(cursor);
    if (token) root.style.setProperty("--st-cursor", token);
    else root.style.removeProperty("--st-cursor");
  }, [cursor]);

  const [saveFailed, setSaveFailed] = useState(false);

  const setCursor = useCallback((id) => {
    if (!CURSOR_IDS.includes(id)) return;
    setCursorState(id);
    setSaveFailed(!writeStoredString(KEY_CURSOR, id));
  }, []);

  const setTrail = useCallback((on) => {
    setTrailState(on === true);
    setSaveFailed(!writeStoredBool(KEY_TRAIL, on === true));
  }, []);

  // Clears only these two preference keys; notes, drawings and accounts are untouched.
  const restoreDefaults = useCallback(() => {
    setCursorState(DEFAULT_CURSOR);
    setTrailState(false);
    const cursorCleared = writeStoredString(KEY_CURSOR, null);
    const trailCleared = writeStoredString(KEY_TRAIL, null);
    setSaveFailed(!(cursorCleared && trailCleared));
  }, []);

  const value = useMemo(
    () => ({ cursor, trail, saveFailed, setCursor, setTrail, restoreDefaults }),
    [cursor, trail, saveFailed, setCursor, setTrail, restoreDefaults],
  );
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}