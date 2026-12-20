import { useCallback, useEffect, useState } from "react";

/**
 * The current time, refreshed on an interval only while `active`. The value is
 * null until mounted, so server and first client render match. The interval is
 * display refresh only: callers compute elapsed time from timestamps. It is
 * recreated, never stacked, when `active` or the rate changes, is cleared on
 * unmount, and the time is recomputed when the tab becomes visible again.
 */
export function useNow(active, intervalMs) {
  const [now, setNow] = useState(null);
  const refresh = useCallback(() => setNow(Date.now()), []);

  useEffect(() => {
    setNow(Date.now());
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    const id = active ? setInterval(() => setNow(Date.now()), intervalMs) : null;
    return () => {
      if (id !== null) clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, intervalMs]);

  return [now, refresh];
}