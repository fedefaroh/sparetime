import { useCallback, useSyncExternalStore } from "react";
import { SHELF_KEY, parseShelf } from "@/lib/program-groups";
import { readStoredString, writeStoredString } from "@/lib/storage";

const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
let chosen = null; // for this visit, even where nothing can be saved

/** [the shelf shown at home, choose(id)]: "all", or one group's, kept in this browser. Known from the first paint after coming back. */
export function useHomeShelf() {
  const shelf = useSyncExternalStore(subscribe, () => chosen ?? parseShelf(readStoredString(SHELF_KEY)), () => "all");
  const choose = useCallback((id) => {
    chosen = id;
    writeStoredString(SHELF_KEY, id);
    listeners.forEach((listener) => listener());
  }, []);
  return [shelf, choose];
}
