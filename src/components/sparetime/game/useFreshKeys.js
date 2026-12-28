import { useEffect, useMemo, useRef } from "react";

/**
 * For a panel that appears over a game. Its main button (`mainRef`) takes the focus whenever `title` changes, and
 * a key still held from playing doesn't press it as it repeats or lifts.
 */
export function useFreshKeys(title) {
  const mainRef = useRef(null);
  const fresh = useRef(new Set()); // keys pressed since the panel appeared
  useEffect(() => {
    fresh.current = new Set();
    mainRef.current?.focus({ preventScroll: true });
  }, [title]);
  const keyProps = useMemo(() => ({
    onKeyDown(event) {
      if (event.repeat) event.preventDefault();
      else fresh.current.add(event.key);
    },
    onKeyUp(event) {
      if (!fresh.current.has(event.key)) event.preventDefault();
      fresh.current.delete(event.key);
    },
  }), []);
  return { mainRef, keyProps };
}
