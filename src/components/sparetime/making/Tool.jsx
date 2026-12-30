import { useCallback } from "react";
import Instrument from "@/components/sparetime/clock/Instrument";
import Cut from "@/components/sparetime/home/Cut";

const LARGEST = 54, SMALL = 18, ROOMY = 100; // in drawn pixels, and the CSS width a name needs to have its thing beside it

/** Something on the bench, with its name cut in the edge under it. In use, it has left its place and its name is pressed in. */
export default function Tool({ plan, place, box, name, label, keys, draw, held, onPick }) {
  const { scale, edge, stand } = plan, size = stand > 20 ? Math.min(LARGEST, stand + 4, box.w) : SMALL;
  const art = useCallback(() => draw(size, size), [draw, size]);
  const thing = held || (size === SMALL && box.w * scale < ROOMY) ? null : <Instrument draw={art} scale={scale} />;
  return (
    <button type="button" aria-label={name} aria-pressed={held} aria-keyshortcuts={keys} onClick={onPick} className="st-hand st-vera-thing" style={place(box)}>
      {size === SMALL ? null : thing}
      <span style={{ height: edge * scale }}>{size === SMALL ? thing : null}<Cut>{label}</Cut></span>
    </button>
  );
}
