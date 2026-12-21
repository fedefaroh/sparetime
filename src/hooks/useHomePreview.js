import { useCallback, useEffect, useState } from "react";
import { readStoredString, writeStoredString } from "@/lib/storage";

// New, isolated preference (Phase 1D): the id of the last program that opened
// successfully, used only to choose the home preview. No other key is touched.
export const KEY_HOME_PREVIEW = "sparetime.home-preview";

/** [rememberedId, remember(id)]. Read after mount so server and client render match. */
export function useHomePreview() {
  const [id, setId] = useState(null);
  useEffect(() => setId(readStoredString(KEY_HOME_PREVIEW)), []);
  const remember = useCallback((next) => {
    setId(next);
    writeStoredString(KEY_HOME_PREVIEW, next);
  }, []);
  return [id, remember];
}