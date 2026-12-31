import { useCallback, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { useSweep } from "@/components/sparetime/music-box/useSweep";
import { TEETH, toothName } from "@/lib/music-box";
import { createStage, starAt } from "@/lib/music-stage";
import { paneOf } from "@/lib/music-room";

const ALL = Array.from({ length: TEETH }, (_, tooth) => tooth);

/**
 * The little theatre in the lid. Its fifteen stars are the fifteen notes, and can be played. What's in the middle can be pushed
 * round. It lives by itself a little, and more when something's sounding.
 */
export default function Stage({ plan, place, scene, turning, still, onPluck }) {
  const pane = paneOf(scene, plan.wide), { w, h } = pane, last = useRef(null), [stop, setStop] = useState(7);
  const stage = useMemo(() => createStage(w, h), [w, h]);
  const paint = useCallback((target, time) => {
    const fresh = turning.tick(time / 1000, still);
    if (!still || fresh || last.current !== target) stage.paint(target, turning);
    last.current = target;
    return fresh;
  }, [stage, turning, still]);
  const sweep = useSweep((tooth, after) => { setStop(tooth); onPluck(tooth, after); });
  const steer = (event) => {
    const to = stop + ({ ArrowRight: 1, ArrowLeft: -1 }[event.key] ?? 0);
    if (to === stop || to < 0 || to >= TEETH) return;
    event.preventDefault();
    setStop(to);
    event.currentTarget.querySelector(`[data-tooth="${to}"]`).focus({ preventScroll: true });
  };
  const wide = Math.round(Math.min(h * 0.6, 60)), top = Math.round(h * 0.52);
  return (
    <div style={place(pane)}>
      <Picture box={pane} scale={plan.scale} paint={paint} idle={still ? 30 : 15} />
      <div role="group" aria-label="The stars, one for each note" className="st-lid-stars" style={{ height: top * plan.scale, paddingInline: (starAt(w, h, 0).x - (starAt(w, h, 1).x - starAt(w, h, 0).x) / 2) * plan.scale }} {...sweep} onKeyDown={steer}>
        {ALL.map((tooth) => <button key={tooth} type="button" data-tooth={tooth} tabIndex={stop === tooth ? 0 : -1} aria-label={toothName(tooth)} className="st-hand" />)}
      </div>
      <button type="button" aria-label="Give it a push" className="st-hand st-lid-dancer" onClick={() => { turning.push(12); [0, 2, 4, 7].forEach((tooth, i) => onPluck(tooth + 7, i * 0.11)); }} style={{ left: (w / 2 - wide / 2) * plan.scale, top: top * plan.scale, width: wide * plan.scale, height: (h - top) * plan.scale }} />
    </div>
  );
}
