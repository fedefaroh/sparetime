import { useCallback, useMemo, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { drawPerson } from "@/lib/chat-person";
import { createPlace } from "@/lib/chat-places";
import { paneOf } from "@/lib/chat-room";
import { Light } from "@/lib/night-drive-light";

/** Them, in their place, alive. Press them and they wave; press the lamp and it goes on or off. */
export default function Scene({ plan, place, part, person, living, still, lamp, onLamp, onWave }) {
  const pane = useMemo(() => paneOf(plan), [plan]), { w, h } = pane, { scale } = plan, shown = useRef(null);
  const spot = useMemo(() => createPlace(person.place, w, h, part), [person.place, w, h, part]), light = useMemo(() => new Light(w, h), [w, h]);
  const u = Math.min(spot.table / (plan.typing ? 88 : 108), w / 84), lit = lamp ?? spot.dark;
  const paint = useCallback((target, time) => {
    living.tick(time / 1000);
    const how = living.how(still), look = still ? JSON.stringify(how) : null;
    if (still && shown.current?.look === look && shown.current.target === target) return false;
    shown.current = { look, target };
    spot.back(light, { t: time / 1000, lamp: lit, still });
    drawPerson(light, w / 2, spot.table, u, person, { ...how, dim: spot.dark ? (lit ? 0.92 : 0.55) : 1 });
    spot.front(light, { lamp: lit });
    light.onto(target);
    return false;
  }, [living, still, spot, light, person, w, u, lit]);
  const look = (event) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect(), x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.4;
    living.look = [Math.max(-1, Math.min(1, x * 3)), Math.max(-1, Math.min(1, y * 3))];
  };
  const at = ({ x, y, w: a, h: b }) => ({ position: "absolute", left: Math.max(0, x) * scale, top: Math.max(0, y) * scale, width: Math.max(a * scale, 44), height: Math.max(b * scale, 44) }), wide = Math.round(62 * u);
  return (
    <div className="st-chat-scene" style={place(pane)} onPointerMove={look} onPointerLeave={() => { living.look = null; }}>
      <Picture box={pane} scale={scale} paint={paint} idle={still ? 10 : 20} />
      <button type="button" aria-label={`Wave to ${person.name}`} className="st-hand" style={at({ x: w / 2 - wide / 2, y: spot.table - 100 * u, w: wide, h: 98 * u })} onClick={onWave} />
      <button type="button" aria-label="Their lamp" aria-pressed={lit} className="st-hand" style={at(spot.lamp)} onClick={() => onLamp(!lit)} />
    </div>
  );
}
