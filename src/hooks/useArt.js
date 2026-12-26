import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { readPalette } from "@/lib/mothlight-draw";

const FRAME = 200; // ms

/**
 * A canvas drawn by `draw(ctx, palette, t)`. While `alive` it moves, five times a second and
 * only when it can be seen; with reduced motion it holds still. Returns the canvas ref.
 */
export function useArt(draw, alive) {
  const { reduceMotion } = useSparetime();
  const ref = useRef(null);
  const time = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const paint = () => draw(ctx, readPalette(), time.current);
    paint();
    if (!alive || reduceMotion) return undefined;
    let seen = true;
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
    });
    watcher.observe(canvas);
    const timer = setInterval(() => {
      if (!seen || document.hidden) return;
      time.current += FRAME / 100;
      paint();
    }, FRAME);
    return () => {
      clearInterval(timer);
      watcher.disconnect();
    };
  }, [draw, alive, reduceMotion]);
  return ref;
}
