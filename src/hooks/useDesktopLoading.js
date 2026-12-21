import { useEffect, useRef, useState } from "react";
import { createDesktopLoading } from "@/lib/desktop-loading";
import { GLITCH_MS } from "@/lib/entrance-transition";

/**
 * Loads the Program Library in after the entrance glitch. Any key, click or
 * tap finishes at once. If the visible count changes while loading (owned
 * programs arriving), it restarts with the new count; once finished it never
 * plays again for this mount.
 */
export function useDesktopLoading(active, count) {
  const [state, setState] = useState(() => ({ loading: active, shown: 0 }));
  const doneRef = useRef(false);

  useEffect(() => {
    if (!active || doneRef.current) return;
    const done = () => {
      doneRef.current = true;
      setState({ loading: false, shown: count });
    };
    const loader = createDesktopLoading({
      count,
      delay: GLITCH_MS,
      onShow: (shown) => setState((current) => ({ ...current, shown })),
      onDone: done,
    });
    const finish = () => loader.finish();
    window.addEventListener("pointerdown", finish, true);
    window.addEventListener("keydown", finish, true);
    loader.start();
    return () => {
      loader.cancel();
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("keydown", finish, true);
    };
  }, [active, count]);

  return state;
}