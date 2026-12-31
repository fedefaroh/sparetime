import { useCallback } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { drawSmall } from "@/lib/post-things";

/** A small letter with its number on: on the desk, in a pigeonhole or in the hand that's carrying it. */
export default function Small({ w, h, scale, n, state = "", back = false }) {
  const draw = useCallback((p) => drawSmall(p, w, h, { n, state, back }), [w, h, n, state, back]);
  return <Drawn w={w} h={h} scale={scale} draw={draw} />;
}
