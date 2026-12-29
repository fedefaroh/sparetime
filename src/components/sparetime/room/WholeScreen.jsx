import { createContext, useContext, useLayoutEffect } from "react";

/** Desktop's way of standing aside. Given true, the header, the library and the status bar go, and given false they come back. */
export const WholeScreen = createContext(null);

/** For a room inside a program that has a window the rest of the time: it takes the whole computer while it's there. */
export function useWholeScreen() {
  const take = useContext(WholeScreen);
  useLayoutEffect(() => {
    take?.(true);
    return () => take?.(false);
  }, [take]);
}
