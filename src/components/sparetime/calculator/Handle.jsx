import { useCallback, useLayoutEffect, useRef, useState } from "react";
import Instrument from "@/components/sparetime/clock/Instrument";
import { drawHandle } from "@/lib/calculator-pieces";

const PULL = [0.35, 0.8, 1, 0.85, 0.5, 0.2, 0];
/** The handle at the machine's side. It goes down when a sum is printed, and pulling it is the same as equals. */
export default function Handle({ plan, place, prints, quiet, onPull }) {
  const [at, setAt] = useState(PULL.length - 1);
  const seen = useRef(prints);
  useLayoutEffect(() => {
    const more = prints > seen.current;
    seen.current = prints;
    if (!more || quiet) return undefined;
    let step = 0;
    setAt(0);
    const timer = setInterval(() => { step += 1; setAt(step); if (step >= PULL.length - 1) clearInterval(timer); }, 38);
    return () => { clearInterval(timer); setAt(PULL.length - 1); };
  }, [prints, quiet]);
  const { w, h } = plan.handle, pull = PULL[at];
  const draw = useCallback(() => drawHandle(w, h, { pull }), [w, h, pull]);
  // The equals key does the same, for everyone who isn't using a pointer.
  return <div aria-hidden="true" onClick={onPull} className="st-hand" style={place(plan.handle)}><Instrument draw={draw} scale={plan.scale} /></div>;
}
