import { useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { highStreetSound, switchSound } from "@/lib/game-sounds";
import { tillLine } from "@/lib/high-street-book";
import { chatAt, keeperAt } from "@/lib/high-street-chat";
import { WIDE, drawTown, spot } from "@/lib/high-street-draw";
import { LAMP, ROOM, TILL, drawPlace, drawRoom, liveRoom, poseRoom } from "@/lib/high-street-rooms";
import { PLACES, charge, createGame, dayOf, priceOf } from "@/lib/high-street-rules";
import { Light } from "@/lib/night-drive-light";

const EVERY = 60, HELLO = 1500, TALKS = 1700, TILL_OPEN = 1100; // thousandths
const within = ([x, y, w, h], [a, b]) => a >= x && a < x + w && b >= y && b < y + h;

/** Inside a place, or for the town clock what's in front of it. `state` is how the shop is to be shown, if not as it stands. */
export function sceneOf(g, at, state = {}) {
  const { id, shop } = PLACES[at], day = g ? dayOf(g) : 0.1;
  if (shop) {
    const now = { owner: null, level: 0, ...g?.shops[id], ...state };
    return liveRoom(drawRoom, id, { price: g ? (now.owner === null ? priceOf(g, id) : charge(g, id)) : PLACES[at].price, ...now }, day);
  }
  if (id !== "clock") return liveRoom(drawPlace, id, day);
  // The clock's outdoors: the tower and the end of the street, twice the size.
  const town = drawTown(g ?? createGame({ seats: [{}] }), day), [w, h] = ROOM, top = spot(at).box[1] - 8, front = new Light(w, h);
  front.rect(0, 0, w, h, (x, y) => town.level[(top + (y >> 1)) * WIDE + (x >> 1)]);
  return { front, back: null, who: null };
}

/**
 * A place with whoever keeps it in it: they breathe, blink, look where the hand is, wave when it comes in, and say something when they're
 * pressed (`onSay`, with { name, says }). The till opens and the lamp goes out. `still` holds them where they are, for a job in hand.
 */
export default function Keeper({ g, at, state, still = false, onSay, tabbed = true }) {
  const { reduceMotion } = useSparetime(), { id, shop } = PLACES[at], { owner = null, level = 0 } = { ...g?.shops[id], ...state };
  const [dim, setDim] = useState(false), [till, setTill] = useState(false), day = g ? dayOf(g) : 0.1, price = state?.price;
  const scene = useMemo(() => sceneOf(g, at, { ...state, dim, till }), [g, at, owner, level, day, price, dim, till]); // eslint-disable-line react-hooks/exhaustive-deps -- the street changes in place
  const ref = useRef(null), picture = useMemo(() => new Light(...ROOM), []), now = useRef({ gaze: 0, look: 0, hello: -9999, talk: -9999, last: 0, said: 0, shut: null });
  const frozen = still || reduceMotion;
  const draw = () => {
    const it = now.current, t = performance.now(), time = t / 1000, waving = !frozen && (t - it.hello < HELLO), talking = !frozen && t - it.talk < TALKS;
    it.gaze += (it.look - it.gaze) * 0.3;
    poseRoom(picture, scene, frozen ? {} : { gaze: it.gaze, blink: (time + at) % 3.9 < 0.13, talk: talking ? Math.max(0, Math.sin(time * 17)) : 0, sway: Math.sin(time * 0.9 + at) * 0.22 + it.gaze * 0.25, low: 0.06 + Math.sin(time * 1.7) * 0.06, ...(waving ? { arms: "wave", bounce: Math.sin(time * 10) } : {}) });
    const context = ref.current?.getContext("2d");
    if (context) picture.show(context);
  };
  useEffect(draw);
  useGameLoop({ running: !frozen, onStep() {}, onDraw() { const t = performance.now(); if (t - now.current.last >= EVERY) { now.current.last = t; draw(); } } });
  // Another place, and they start from the beginning and say hello.
  useEffect(() => {
    const it = now.current;
    Object.assign(it, { said: 0, hello: performance.now() + 150 });
    setTill(false);
    return () => clearTimeout(it.shut);
  }, [at]);
  // They look towards the hand, wherever on the screen it is.
  useEffect(() => {
    const look = (event) => { const box = ref.current?.getBoundingClientRect(); if (box) now.current.look = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width * 0.56) / (box.width * 0.6))); };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, []);
  const name = keeperAt(at);
  const talk = () => {
    if (!name) { highStreetSound("clock"); return; }
    now.current.talk = performance.now();
    onSay?.(chatAt(at, now.current.said, { owner, yours: Boolean(g) && owner !== null && g.seats[owner]?.person && owner === g.turn }));
    now.current.said += 1;
  };
  const press = (event) => {
    if (still) return;
    const box = ref.current.getBoundingClientRect(), here = event.detail ? [((event.clientX - box.left) / box.width) * ROOM[0], ((event.clientY - box.top) / box.height) * ROOM[1]] : [-1, -1];
    if (shop && owner !== null && within(TILL, here)) {
      highStreetSound("coin");
      setTill(true);
      clearTimeout(now.current.shut);
      now.current.shut = setTimeout(() => setTill(false), TILL_OPEN);
      now.current.talk = performance.now();
      onSay?.({ name, says: tillLine(g, at) });
    } else if (shop && owner !== null && level > 0 && within(LAMP, here)) { switchSound(dim); setDim(!dim); } else talk();
  };
  return (
    <button type="button" tabIndex={tabbed && !still ? undefined : -1} aria-label={name ? `Talk to ${name}` : "Strike the clock"} className="st-hand st-parade-keeper" onPointerEnter={() => { now.current.hello = performance.now(); }} onClick={press}>
      <canvas ref={ref} width={ROOM[0]} height={ROOM[1]} aria-hidden="true" />
    </button>
  );
}
