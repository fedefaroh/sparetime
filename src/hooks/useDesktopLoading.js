import { useEffect, useState } from "react";
import { createDesktopLoading } from "@/lib/desktop-loading";
import { GLITCH_MS } from "@/lib/entrance-transition";

/** Loads the desktop icons in after the entrance glitch. Any key, click or tap finishes at once. */
export function useDesktopLoading(active, count) {
  const [state, setState] = useState(() => ({ loading: active, shown: 0 }));

  useEffect(() => {
    if (!active) return;
    const loader = createDesktopLoading({
      count,
      delay: GLITCH_MS,
      onShow: (shown) => setState((current) => ({ ...current, shown })),
      onDone: () => setState({ loading: false, shown: count }),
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