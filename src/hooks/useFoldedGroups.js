import { useCallback, useEffect, useState } from "react";
import { DEFAULT_FOLDED, FOLDED_KEY, parseFolded } from "@/lib/program-groups";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** [folded group ids, toggle(id)]: which groups of the Program Library are folded away, kept in this browser. */
export function useFoldedGroups() {
  const [folded, setFolded] = useState(DEFAULT_FOLDED);
  useEffect(() => setFolded(parseFolded(readStoredString(FOLDED_KEY))), []);
  const toggle = useCallback(
    (id) => {
      const next = folded.includes(id) ? folded.filter((other) => other !== id) : [...folded, id];
      setFolded(next);
      writeStoredString(FOLDED_KEY, JSON.stringify(next));
    },
    [folded],
  );
  return [folded, toggle];
}
