import { useEffect, useRef } from "react";

/** The usual keys for something being made: save, undo and redo. Undo is left alone while you're typing. `on` is false when there's nothing to change. */
export function useEditKeys({ on, onSave, onUndo, onRedo }) {
  const onKey = (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || !on) return;
    const key = event.key.toLowerCase();
    if (key === "s") onSave();
    else if (event.target.tagName === "INPUT" && event.target.type !== "range") return;
    else if (key === "y" || (key === "z" && event.shiftKey)) onRedo();
    else if (key === "z") onUndo();
    else return;
    event.preventDefault();
  };
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const listen = (event) => latest.current(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
}
