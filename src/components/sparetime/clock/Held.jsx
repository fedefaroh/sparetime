import { useLayoutEffect, useRef } from "react";
import Cut from "@/components/sparetime/home/Cut";
import Instrument from "@/components/sparetime/clock/Instrument";

const SETTLE = 600; // milliseconds

/**
 * What's being held, large, and the plate under it: what it says, a line about it, and its keys. When `guard` changes other
 * keys come where those were, so the second press of a quick double one is let go: stopping an alarm must never switch it off too.
 */
export default function Held({ plan, place, draw, every, now, onPress, title, says, about, label, guard = false, children }) {
  const changed = useRef(-SETTLE);
  useLayoutEffect(() => { changed.current = performance.now(); return () => { changed.current = performance.now(); }; }, [guard]);
  const settle = (event) => { if (event.detail > 1 && performance.now() - changed.current < SETTLE) { event.preventDefault(); event.stopPropagation(); } };
  return (
    <section aria-label={label}>
      {/* Pressing the thing itself does what its first key does. The key is there for everyone else. */}
      <div style={place(plan.held)} onClick={onPress} className={onPress ? "st-hand" : undefined}><Instrument draw={draw} scale={plan.scale} every={every} now={now} /></div>
      <div className="st-vera-plate" style={place(plan.plate)}>
        <h2><Cut>{title}</Cut>{says ? <b><Cut>{says}</Cut></b> : null}</h2>
        <p><Cut>{about}</Cut></p>
        <div className="st-vera-keys" onClickCapture={settle}>{children}</div>
      </div>
    </section>
  );
}
