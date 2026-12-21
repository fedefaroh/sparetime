import { useEffect, useState } from "react";

/**
 * The visible area while an on-screen keyboard is open: { height, top }, or
 * null when it is closed. Moved here from the program frame so the whole
 * environment can fit the active program to the space that is left.
 */
export function useKeyboardInset() {
  const [box, setBox] = useState(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const next = viewport.height < window.innerHeight - 80 ? { height: viewport.height, top: viewport.offsetTop } : null;
      setBox((current) => (current?.height === next?.height && current?.top === next?.top ? current : next));
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return box;
}