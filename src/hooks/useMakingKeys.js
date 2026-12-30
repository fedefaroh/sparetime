import { useEffect, useRef } from "react";

/** Keys for a thing being made: a letter picks a tool, and Control or Command with Z undoes (with Shift, does it again). Typing is left alone. */
export function useMakingKeys({ letters, undo, redo }) {
  const latest = useRef(null);
  useEffect(() => { latest.current = { letters, undo, redo }; });
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.repeat) return;
      if (!(event.target instanceof Element) || !event.target.closest("[data-sparetime-program-window]") || event.target.closest("input, select, textarea")) return;
      const key = event.key.toLowerCase(), now = latest.current, held = event.ctrlKey || event.metaKey;
      const does = held ? { z: event.shiftKey ? now.redo : now.undo, y: now.redo }[key] : now.letters[key];
      if (!does) return;
      event.preventDefault();
      does();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
