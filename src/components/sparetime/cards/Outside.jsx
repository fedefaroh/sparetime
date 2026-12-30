import { useCallback, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { createView } from "@/lib/carriage-view";

const STILL = 5, SLIDE = 0.16; // px a press may wander, and how much of the way the blind goes each time it's drawn

/** The window, with the valley going by. Its blind comes down with a press, or as far as it's pulled. */
export default function Outside({ plan, place, part, still }) {
  const { view: box, scale } = plan;
  const [blind, setBlind] = useState(0);
  const view = useMemo(() => createView(box.w, box.h, part), [box.w, box.h, part]);
  const now = useRef({ shown: 0, to: 0, pull: null }), settled = still ? blind : 0;
  const paint = useCallback((target, time) => {
    const at = now.current, far = at.to - at.shown;
    at.shown = still ? settled : Math.abs(far) < 0.01 || at.pull ? at.to : at.shown + far * SLIDE;
    view.paint(target, still ? 24 : time / 1000, at.shown);
    return !still && (Boolean(at.pull) || at.shown !== at.to);
  }, [view, still, settled]);
  const set = (to) => { now.current.to = to; setBlind(to); };
  const move = ({ clientY }) => {
    const { pull } = now.current;
    if (!pull) return;
    if (Math.abs(clientY - pull.y) >= STILL) pull.moved = true;
    if (pull.moved) set(Math.max(0, Math.min(1, pull.from + (clientY - pull.y) / (box.h * scale))));
  };
  const end = () => { const { pull } = now.current; now.current.pull = null; now.current.pulled = pull?.moved; };
  return (
    <button
      type="button"
      aria-label="Window blind"
      aria-pressed={blind > 0.5}
      className="st-hand st-cards-window"
      style={place(box)}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); now.current.pull = { y: event.clientY, from: blind, moved: false }; }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={() => { if (!now.current.pulled) set(blind > 0.5 ? 0 : 1); now.current.pulled = false; }}
    >
      <Picture box={box} scale={scale} paint={paint} idle={12} still={still} />
    </button>
  );
}
