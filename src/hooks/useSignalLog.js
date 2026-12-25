import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_LOG, SIGNAL_LOG_KEY, logText, parseLog } from "@/lib/signal-log";
import { readStoredString, writeStoredString } from "@/lib/storage";

/**
 * The saved station log. Empty on the first render, to match the server, then
 * read from this device. Every change starts from what is stored now, so another
 * tab's progress is kept; with storage blocked it goes on from what is on screen.
 */
export function useSignalLog() {
  const [log, setLog] = useState(EMPTY_LOG);
  const latest = useRef(EMPTY_LOG);

  const show = useCallback((next) => {
    latest.current = next;
    setLog(next);
  }, []);
  useEffect(() => show(parseLog(readStoredString(SIGNAL_LOG_KEY))), [show]);

  const update = useCallback((change) => {
    const raw = readStoredString(SIGNAL_LOG_KEY);
    const before = raw === null ? latest.current : parseLog(raw);
    const next = change(before);
    if (next !== before) writeStoredString(SIGNAL_LOG_KEY, logText(next));
    show(next);
  }, [show]);

  return { log, update };
}
