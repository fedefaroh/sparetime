import { useLayoutEffect, useRef } from "react";
import { useLettering } from "@/hooks/useLettering";

const NARROWEST = 70;

/**
 * Lettering cut into the wood (the filter is in room/CutFilter). With `room`, in CSS pixels, a long name takes a narrower
 * cut of the same letters, and `short` says it another way if even that won't go: never a smaller size or a cut-off end.
 */
export default function Cut({ children: text, short, room }) {
  const ref = useRef(null);
  const lettering = useLettering();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!room) return;
    const fits = (words) => {
      element.textContent = words;
      for (let width = 100; width >= NARROWEST; width -= 5) {
        element.style.fontStretch = `${width}%`;
        if (element.getBoundingClientRect().width <= room) return true;
      }
      return false;
    };
    if (!fits(text) && short) fits(short);
  }, [text, short, room, lettering]);

  return <span ref={ref} className="st-cut">{text}</span>;
}
