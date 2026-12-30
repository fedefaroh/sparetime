import { useCallback } from "react";
import Instrument from "@/components/sparetime/clock/Instrument";
import Cut from "@/components/sparetime/home/Cut";

/** One of the things on the counter. The one in use has left its place, and its name is pressed in. */
export default function OnCounter({ plan, place, box, name, label, draw, held, part, today, onOpen }) {
  const { thing, scale, edge, shape } = plan;
  const art = useCallback(() => draw(thing, thing, part, today), [draw, thing, part, today]);
  return (
    <button type="button" aria-label={name} aria-pressed={held} onClick={onOpen} className="st-hand st-vera-thing" style={place(box)}>
      {thing && !held && draw ? <Instrument draw={art} scale={scale} className={shape === "wide" ? "st-till-thing" : ""} /> : null}
      <span style={{ height: edge * scale }}><Cut>{label}</Cut></span>
    </button>
  );
}
