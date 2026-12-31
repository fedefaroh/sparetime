import { useCallback, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { stampSound } from "@/lib/game-sounds";
import { LOG, createFire } from "@/lib/hearth-fire";

/** The fire. Pressing it puts a log on, and it burns up for a while. */
export default function Fire({ plan, place, still }) {
  const { fire: box, scale } = plan;
  const fire = useMemo(() => createFire(box.w, box.h), [box.w, box.h]), lit = useRef(null), [logs, setLogs] = useState(0);
  const paint = useCallback((target, time) => {
    const since = lit.current === null ? LOG : (performance.now() - lit.current) / 1000;
    fire.paint(target, still ? 3.3 : time / 1000, still ? logs % 2 : Math.max(0, 1 - since / LOG));
    return false;
  }, [fire, still, logs]);
  return (
    <button type="button" aria-label="Put a log on the fire" className="st-hand st-hearth-fire" style={place(box)} onClick={() => { lit.current = performance.now(); stampSound(); if (still) setLogs(logs + 1); }}>
      <Picture box={box} scale={scale} paint={paint} idle={10} still={still} />
    </button>
  );
}
