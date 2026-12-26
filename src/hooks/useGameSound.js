import { useCallback, useSyncExternalStore } from "react";
import { isQuiet, setQuiet, watchQuiet } from "@/lib/game-quiet";

/** [on, setOn] for one game's sounds, remembered on this device. */
export function useGameSound(id) {
  const on = !useSyncExternalStore(watchQuiet, () => isQuiet(id), () => false);
  return [on, useCallback((next) => setQuiet(id, !next), [id])];
}
