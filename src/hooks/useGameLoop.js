import { useEffect, useRef } from "react";

/** Sent when the program's own Menu opens over it, so a running game pauses. */
export const AWAY_EVENT = "sparetime:away";
const MAX_CATCH_UP = 5; // steps; a longer stall slows the game instead of skipping ahead

/**
 * Runs a game at a steady 60 steps a second on any screen while `running`.
 * `onStep` moves the game on; `onDraw` draws once a frame, and is told how much
 * of the next step has gone by, from 0 to 1, for a game that's drawn between its steps. `onAway` is called
 * when the page is hidden or loses focus, or the program's Menu opens, so the game can pause itself.
 */
export function useGameLoop({ running, onStep, onDraw, onAway }) {
  const latest = useRef({});
  useEffect(() => {
    latest.current = { onStep, onDraw, onAway };
  });

  useEffect(() => {
    if (!running) return undefined;
    const size = 1000 / 60;
    let frame = null;
    let before = null;
    let owed = 0;
    const tick = (now) => {
      owed = Math.min(owed + (before === null ? size : now - before), size * MAX_CATCH_UP);
      before = now;
      while (owed >= size - 0.5) {
        owed = Math.max(0, owed - size);
        latest.current.onStep();
      }
      latest.current.onDraw(owed / size);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const away = () => latest.current.onAway?.();
    const onHidden = () => document.hidden && away();
    window.addEventListener("blur", away);
    window.addEventListener(AWAY_EVENT, away);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", away);
      window.removeEventListener(AWAY_EVENT, away);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [running]);
}
