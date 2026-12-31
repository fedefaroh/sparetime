import { useCallback, useMemo, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { drawCompany, drawPerson } from "@/lib/chat-person";
import { WEATHERS, createPlace } from "@/lib/chat-places";
import { paneOf } from "@/lib/chat-room";
import { thingSound } from "@/lib/chat-sounds";
import { Light } from "@/lib/night-drive-light";

const USE = { mug: "Have a sip", glass: "Have a drink", cone: "Have some ice cream", book: "Turn a page", bloom: "Smell the flower", harp: "Play the harmonica", yoyo: "Spin the yo-yo" };

/** Them, in their place, alive. Everything in it does something: them, what they're holding, whoever's with them, and the room. */
export default function Scene({ plan, place, part, person, living, still, lamp, weather, onLamp, onWeather, onBook }) {
  const pane = useMemo(() => paneOf(plan), [plan]), { w, h } = pane, { scale } = plan, shown = useRef(null);
  const spot = useMemo(() => createPlace(person.place, w, h, part), [person.place, w, h, part]), light = useMemo(() => new Light(w, h), [w, h]);
  const u = Math.min(spot.table / (plan.typing ? 106 : 110), w / 84), lit = lamp ?? spot.dark, beside = { x: Math.min(w - 13 * u, w / 2 + 47 * u), y: spot.table + 4 * spot.k };
  const paint = useCallback((target, time) => {
    living.tick(time / 1000);
    const how = living.how(still), acts = living.acts(still), hop = living.hopping(still), look = still ? JSON.stringify([how, acts, hop]) : null;
    if (still && shown.current?.look === look && shown.current.target === target && shown.current.paint === paint) return false;
    shown.current = { look, target, paint };
    const t = still ? 1 : time / 1000, dim = spot.dark ? (lit ? 0.92 : 0.55) : 1;
    spot.back(light, { t, lamp: lit, still, weather, acts });
    drawPerson(light, w / 2, spot.table, u, person, { ...how, dim });
    spot.front(light, { lamp: lit });
    drawCompany(light, beside.x, beside.y, u, person.pet, t, hop, dim);
    light.onto(target);
    return false;
  }, [living, still, spot, light, person, w, u, lit, weather, beside.x, beside.y]);
  const look = (event) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect(), x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.4;
    living.look = [Math.max(-1, Math.min(1, x * 3)), Math.max(-1, Math.min(1, y * 3))];
  };
  // Where each thing is pressed: never smaller than a fingertip, and never off the edge of the picture.
  const at = ({ x, y, w: a, h: b }) => { const wide = Math.min(w * scale, Math.max(a * scale, 44)), tall = Math.min(h * scale, Math.max(b * scale, 44)), mid = [(x + a / 2) * scale, (y + b / 2) * scale]; return { position: "absolute", left: Math.max(0, Math.min(w * scale - wide, mid[0] - wide / 2)), top: Math.max(0, Math.min(h * scale - tall, mid[1] - tall / 2)), width: wide, height: tall }; };
  const see = (box) => living.see([Math.max(-1, Math.min(1, ((box.x + box.w / 2) / w - 0.5) * 3)), Math.max(-1, Math.min(1, ((box.y + box.h / 2) / h - 0.32) * 3))]);
  const sky = WEATHERS.findIndex(([id]) => id === weather), next = WEATHERS[(sky + 1) % WEATHERS.length], [mx, top] = [w / 2, spot.table];
  const press = (id, box, does) => () => { thingSound(id); see(box); does(); };
  const inRoom = plan.typing ? [] : [
    { id: "sky", label: `The sky. It’s ${WEATHERS[sky][1]}`, box: spot.sky, does: () => onWeather(next[0]) },
    ...spot.things.map(({ id, label, long, ...box }) => ({ id, label, box, does: () => living.start(id, long) })),
    { id: "lamp", label: "Their lamp", pressed: lit, box: spot.lamp, does: () => onLamp(!lit) },
    ...(onBook ? [{ id: "lamp", key: "book", label: "Their book, on the table", box: spot.book, does: onBook }] : []),
  ];
  const onThem = [
    { id: "five", label: `High five ${person.name}`, box: { x: mx - 30 * u, y: top - 50 * u, w: 60 * u, h: 50 * u }, does: () => living.five() },
    { id: "face", label: `Make ${person.name} smile`, box: { x: mx - 18 * u, y: top - 96 * u, w: 36 * u, h: 44 * u }, does: () => living.tickle() },
    ...(USE[person.hold] && !plan.typing ? [{ id: person.hold === "harp" ? "harp" : "use", key: "hold", label: USE[person.hold], box: { x: mx - 3 * u, y: top - 18 * u, w: 24 * u, h: 20 * u }, does: () => living.use() }] : []),
    ...(person.pet !== "none" && !plan.typing ? [{ id: "pet", label: "Whoever’s on the table", box: { x: beside.x - 12 * u, y: beside.y - 22 * u, w: 25 * u, h: 23 * u }, does: () => living.hop() }] : []),
  ];
  return (
    <div className="st-chat-scene" role="group" aria-label={`${person.name}, and where they are`} style={place(pane)} onPointerMove={look} onPointerLeave={() => { living.look = null; }}>
      <Picture box={pane} scale={scale} paint={paint} idle={still ? 10 : 20} />
      {[...inRoom, ...onThem].map(({ id, key, label, pressed, box, does }) => <button key={key ?? id} type="button" aria-label={label} aria-pressed={pressed} className="st-hand" style={at(box)} onClick={press(id, box, does)} />)}
    </div>
  );
}
