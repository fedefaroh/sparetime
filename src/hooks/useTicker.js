import { useEffect, useState } from "react";

/** The time in milliseconds, updated every `every` of them while the page can be seen. Null until mounted. */
export function useTicker(every) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => { if (!document.hidden) setNow(Date.now()); };
    setNow(Date.now());
    const id = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [every]);
  return now;
}
