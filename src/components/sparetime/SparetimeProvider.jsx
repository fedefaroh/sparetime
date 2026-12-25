import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { readStoredBool, writeStoredBool, writeStoredString } from "@/lib/storage";

const KEY_ENTERED = "sparetime.entered";
const KEY_REDUCE_MOTION = "sparetime.reduce-motion";

const SparetimeContext = createContext(null);

/**
 * Shell state shared by the entrance, the desktop and every program:
 * remembered entry, the motion preference, and the desktop position/focus a
 * program must restore when it closes. Program content state lives with the
 * program, so navigation stays separate from it.
 */
export function SparetimeProvider({ children }) {
  const [entered, setEntered] = useState(null); // null until storage has been read
  const [test, setTest] = useState({ count: 0, text: "" });
  const [motionChoice, setMotionChoice] = useState(null); // null = follow the system
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);

  const desktopReturn = useRef(null);

  useEffect(() => {
    setEntered(readStoredBool(KEY_ENTERED) === true);
    setMotionChoice(readStoredBool(KEY_REDUCE_MOTION));

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSystemReduceMotion(media.matches);
    const onChange = (event) => setSystemReduceMotion(event.matches);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, []);

  const enter = useCallback(() => {
    setEntered(true);
    writeStoredBool(KEY_ENTERED, true);
  }, []);

  // true, false, or null to follow the device again.
  const setReduceMotion = useCallback((value) => {
    setMotionChoice(value);
    if (value === null) writeStoredString(KEY_REDUCE_MOTION, null);
    else writeStoredBool(KEY_REDUCE_MOTION, value);
  }, []);

  const value = useMemo(
    () => ({
      entered,
      enter,
      test,
      setTest,
      reduceMotion: motionChoice ?? systemReduceMotion,
      reduceMotionIsExplicit: motionChoice !== null,
      setReduceMotion,
      // Called before opening a program so the desktop can restore its scroll
      // position and the icon that opened it once the program closes.
      // Close passes the position recorded in the program's history entry.
      rememberOpen(programId, scrollY = window.scrollY) {
        desktopReturn.current = { id: programId, scrollY };
      },
      // A fresh entry starts at the top of the desktop with the shell focused.
      // `returning` is true for someone who has been here before.
      rememberEntry(returning = false) {
        desktopReturn.current = { id: null, scrollY: 0, returning };
      },
      // True when the desktop is being reached from the entrance. Read only.
      isFreshEntry() {
        return desktopReturn.current?.id === null;
      },
      isReturningEntry() {
        return desktopReturn.current?.returning === true;
      },
      takeDesktopReturn() {
        const next = desktopReturn.current;
        desktopReturn.current = null;
        return next;
      },
    }),
    [entered, enter, test, motionChoice, systemReduceMotion, setReduceMotion],
  );

  return <SparetimeContext.Provider value={value}>{children}</SparetimeContext.Provider>;
}

export function useSparetime() {
  const context = useContext(SparetimeContext);
  if (!context) throw new Error("useSparetime must be used inside SparetimeProvider");
  return context;
}