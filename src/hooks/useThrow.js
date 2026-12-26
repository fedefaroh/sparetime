import { useState } from "react";

/**
 * A throw takes a moment to land. The roll is decided, and saved, as it leaves the hand; until
 * the dice come to rest, `shown` is how things stood before, so nothing gives it away.
 */
export function useThrow(state) {
  const [before, setBefore] = useState(null);
  const [throws, setThrows] = useState(0);
  return {
    throws,
    rolling: before !== null,
    shown: before ?? state,
    start() {
      setBefore(state);
      setThrows((count) => count + 1);
    },
    settled: () => setBefore(null),
  };
}
