import { useLayoutEffect } from "react";
import { useLettering } from "@/hooks/useLettering";

const NARROWEST = 62;

/** One width of lettering for every name on a shelf (`ref`): whichever the longest needs to fit over its thing. */
export function useOneWidth(ref, plan) {
  const lettering = useLettering();
  useLayoutEffect(() => {
    const names = [...ref.current.querySelectorAll(".st-cut")];
    const rooms = names.map((name) => name.closest("button").clientWidth - 8 * plan.scale);
    for (let width = 100; width >= NARROWEST; width -= 2) {
      for (const name of names) name.style.fontStretch = `${width}%`;
      if (names.every((name, i) => name.getBoundingClientRect().width <= rooms[i])) break;
    }
  }, [ref, plan, lettering]);
}
