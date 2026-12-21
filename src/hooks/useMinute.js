import { useEffect, useState } from "react";

/** The current time, updated on each minute. Null until mounted so server and client renders match. */
export function useMinute() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    let id;
    const tick = () => {
      clearTimeout(id);
      const date = new Date();
      setNow(date);
      id = setTimeout(tick, 60000 - (date.getSeconds() * 1000 + date.getMilliseconds()));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return now;
}