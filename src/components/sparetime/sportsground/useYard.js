import { createContext, useContext, useEffect } from "react";

export const YardContext = createContext(null);
/** How much room there is: { w, h } in CSS pixels, whether that's `tall` (a phone upright) or `short` (one sideways), and `unkept`. */
export const useYard = () => useContext(YardContext);

/** What Escape does here: always one step back. */
export function useEscape(back) {
  const { escape } = useYard();
  useEffect(() => {
    escape.current = back;
  });
}

/** How big the picture is when there's a scoreboard beside it, or under it on a phone: its height, and what's left under it. */
export function besideBoard({ w, h, tall, short }) {
  if (tall) return [Math.min(Math.round((w * 416) / 450), Math.round(h * (h < 700 ? 0.4 : 0.47))), 0];
  const strip = Math.max(short ? 24 : 96, h - Math.max(Math.round((w * 416) / 800), Math.round(h * 0.6)));
  return [h - strip, strip];
}
