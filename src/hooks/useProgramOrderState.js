import { useCallback, useEffect, useState } from "react";
import { PROGRAM_ORDER_KEY, mergeOrder, parseOrder } from "@/lib/program-order";
import { readStoredString, writeStoredString } from "@/lib/storage";

/**
 * The saved Program Library order (program ids), owned by
 * PreferencesProvider. null is the default order.
 */
export function useProgramOrderState(setSaveFailed) {
  const [programOrder, setProgramOrder] = useState(null);

  useEffect(() => {
    setProgramOrder(parseOrder(readStoredString(PROGRAM_ORDER_KEY)));
  }, []);

  // visibleIds: the edited order of the programs shown now.
  const saveProgramOrder = useCallback(
    (visibleIds) => {
      const next = mergeOrder(programOrder, visibleIds);
      setProgramOrder(next);
      setSaveFailed(!writeStoredString(PROGRAM_ORDER_KEY, JSON.stringify(next)));
    },
    [programOrder, setSaveFailed],
  );

  // Clears only the order key; no program data is touched.
  const restoreProgramOrder = useCallback(() => {
    setProgramOrder(null);
    setSaveFailed(!writeStoredString(PROGRAM_ORDER_KEY, null));
  }, [setSaveFailed]);

  return { programOrder, saveProgramOrder, restoreProgramOrder };
}