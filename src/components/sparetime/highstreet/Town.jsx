import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { TAKES, TRAIN } from "@/hooks/useHighStreet";
import { HIGH, LINE, LINED, MAP, WIDE, along, chimneys, drawMap, drawPeople, drawTown, placeAt, spot } from "@/lib/high-street-draw";
import { dayOf, isIn, newsOf, ratesAt } from "@/lib/high-street-rules";
import { about } from "@/lib/high-street-talk";
import { highStreetSound } from "@/lib/game-sounds";
import { Light } from "@/lib/night-drive-light";
import { HANGS, OPENS, SKIES, createLife, drawLife, dropBanner, gatesDown, handAt, onBanner, pokePlace, pressLife, stepLife, trainAt, tugBanner } from "@/lib/street-life";

const EVERY = 45; // thousandths between one picture and the next
const STILL = 6; // px a press may wander before it's a drag

/** A shop part of the way through changing: the old one is still there below the shutter, or ahead of the brush. Says where the painter is. */
function changing(p, { kind, at, old, from }, now) {
  const [x, y, w, h] = spot(at).box;
  const done = 1 - (1 - Math.min(1, (now - from) / TAKES[kind])) ** 2;
  const [top, right, left] = [Math.max(0, y - 20), Math.min(WIDE, x + w + 6), Math.max(0, x - 6)];
  const before = (fromX, toY) => {
    for (let row = top; row < toY; row += 1) p.level.set(old.level.subarray(row * WIDE + fromX, row * WIDE + right), row * WIDE + fromX);
  };
  if (kind === "open") {
    const shutter = Math.round(y + h - done * h);
    before(left, shutter);
    p.rect(x + 1, shutter - 2, w - 2, 2, 0.95);
    return null;
  }
  const brush = Math.round(x + done * w);
  if (brush < right) before(Math.max(0, brush), y + h);
  return { x: brush, y: y + h - 8, age: (now - from) / 1000 };
}

/**
 * The town, in the window. `scene` is from createScene, and is looked at each time it's drawn. `idle` is a street to show when nobody's
 * playing. Press a place, or once the dice are down take hold of whoever's turn it is and walk them there. Where it doesn't all fit, it can be pulled along.
 *
 * It's alive the rest of the time (street-life.js): the banner can be pulled, a fast hand makes a gust, and a place answers before the page
 * about it opens (`onPlace`). `onChoose` has the first say, for a place that's one of the choices. `kept` is the one being read about, and
 * `onLook` hears which one the hand's over.
 */
export default function Town({ plan, place, scene, idle, label, kept = null, onLook, onChoose, onPlace }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null), canvasRef = useRef(null), mapRef = useRef(null), hand = useRef(null), dragged = useRef(false);
  const picture = useMemo(() => new Light(WIDE, HIGH), []), map = useMemo(() => new Light(...MAP), []);
  const shown = useRef({ key: "", day: null, last: 0, step: 0 }), life = useMemo(() => createLife(), []), opening = useRef(null), [fair, setFair] = useState(0);
  const [near, setNear] = useState(null); // what's under the pointer: "place", or "you"
  const { zoom, town: { w, h }, scale } = plan;

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const now = performance.now();
    const { g } = scene;
    // Shops whose owner has just gone are still theirs until the last shutter's down.
    const street = scene.leaving ? { ...g, shops: { ...g.shops, ...scene.leaving } } : (g ?? idle);
    const at = shown.current;
    // The light goes a little at a time, and starts from the hour it is. The next morning is simply there.
    const to = g ? dayOf(g) : 0.04;
    at.day = reduceMotion || at.day === null || to < at.day || Math.abs(to - at.day) < 0.002 ? to : at.day + (to - at.day) * 0.05;
    const day = Math.round(at.day * 48) / 48;
    const sky = (g ? !g.over && newsOf(g).sky : SKIES[fair]) || "clear";
    const key = JSON.stringify([street.shops, day, sky, scene.shut && [...scene.shut], ratesAt(street)]);
    if (key !== at.key) {
      at.key = key;
      scene.town = drawTown(street, day, sky, (id) => Boolean(scene.shut?.has(id)));
    }
    picture.level.set(scene.town.level);
    picture.air = scene.town.air;
    const hot = scene.looking ?? kept ?? null, answer = !scene.ways.length, shut = (id) => Boolean(scene.shut?.has(id));
    if (reduceMotion) Object.assign(life, { hot, warm: hot === null ? 0 : 1 });
    else stepLife(life, Math.min(0.1, (now - at.step) / 1000), { sky, hot: answer ? hot : null, quiet: day > 0.85 });
    at.step = now;
    life.hang = Math.max(0, Math.min(HANGS, Math.round((boxRef.current?.scrollTop ?? 0) / zoom) - 3));
    drawLife(picture, life, { g: street, day, sky, shut, answer, toLet: !g });
    const painter = scene.change ? changing(picture, scene.change, now) : null;
    drawPeople(picture, {
      people: g ? g.seats.map((seat, i) => ({ seat: i, name: seat.figure, far: scene.far[i], moving: scene.moving === i, turn: !g.over && g.turn === i, out: !isIn(seat) })) : [],
      ways: scene.ways.map((way) => ({ at: way.to, label: String(way.steps), on: scene.hot === way.to })),
      time: reduceMotion ? 0 : life.time, sky, day, bus: scene.bus ?? life.bus, coming: scene.train ? Math.min(1, (now - scene.train) / TRAIN) : trainAt(life), down: gatesDown(life) || Boolean(g && !g.over && g.seats.some((seat) => seat.wait)), calm: reduceMotion, smoke: chimneys(street), painter,
      wind: life.wind, blown: life.blown, walkers: life.walkers, puss: life.puss,
      tags: scene.tags.map((tag) => ({ ...tag, age: Math.max(0, (now - tag.born) / 1000) })),
    });
    picture.show(context);
    if (!mapRef.current) return;
    const box = boxRef.current;
    drawMap(map, { g: street, far: g ? scene.far : [], ways: scene.ways, hot: scene.hot, turn: g && !g.over ? g.turn : null, view: [box.scrollLeft / box.scrollWidth, box.clientWidth / box.scrollWidth], time: reduceMotion ? 0 : now / 1000 });
    map.show(mapRef.current.getContext("2d"));
  }, [scene, idle, picture, map, reduceMotion, life, kept, fair, zoom]);
  useEffect(draw); // whatever has just been said or pressed
  useGameLoop({
    running: !reduceMotion,
    onStep() {},
    onDraw() {
      const now = performance.now();
      if (now - shown.current.last < EVERY) return;
      shown.current.last = now;
      draw();
    },
  });

  // Where the town doesn't fit, the window goes along with whoever's walking, and up or down to their street. With `ahead`, most of
  // what's in it is the way they're facing. `show` only moves it for a place that's out of sight.
  useEffect(() => {
    let aim = 0;
    scene.follow = (at, smooth = true, ahead = false) => {
      const box = boxRef.current;
      if (!box || hand.current) return;
      const { x, y } = spot(at), behind = !ahead ? 0.5 : along(at + 0.1).dir < 0 && at !== 0 ? 0.84 : 0.16;
      aim = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, x * zoom - box.clientWidth * behind));
      box.scrollTo({ left: aim, top: box.clientHeight > 280 * zoom ? HIGH * zoom : y * zoom - box.clientHeight * 0.8, behavior: smooth ? "smooth" : "auto" });
    };
    scene.show = (at) => {
      const [x, , wide] = spot(at).box, left = x * zoom - aim;
      if (left < 0 || left + wide * zoom > boxRef.current?.clientWidth) scene.follow(at, !reduceMotion);
    };
    const { g } = scene;
    scene.follow(g ? g.seats[g.turn].at : LINED, false, Boolean(scene.ways.length));
    if (!g && boxRef.current) boxRef.current.scrollLeft = LINE * zoom - boxRef.current.clientWidth / 2; // the banner in the middle
    return () => { scene.follow = () => {}; scene.show = () => {}; };
  }, [scene, zoom, w, h, reduceMotion]);

  const inTown = ({ clientX, clientY }) => { const box = canvasRef.current.getBoundingClientRect(); return [((clientX - box.left) / box.width) * WIDE, ((clientY - box.top) / box.height) * HIGH]; };
  const seatNear = (event) => {
    if (!scene.ways.length) return false;
    const [x, y] = inTown(event), me = along(scene.far[scene.g.turn]);
    return Math.abs(x - me.x) < 22 && y > me.y - 52 && y < me.y + 14;
  };
  /** How far along the pavement a hand at x, y has got, from where they stood to the furthest the dice go. */
  const walkedTo = ([x, y]) => {
    const { g, ways } = scene, from = g.seats[g.turn].at, far = Math.max(...ways.map(({ steps }) => steps));
    let best = [Infinity, 0];
    for (let t = 0; t <= far; t += 0.125) { const at = along(from + t), away = (at.x - x) ** 2 + (at.y - 18 - y) ** 2; if (away < best[0]) best = [away, t]; }
    return best[1];
  };
  const wayAt = (walked) => (walked < 0.6 ? null : scene.ways.reduce((a, b) => (Math.abs(b.steps - walked) < Math.abs(a.steps - walked) ? b : a)));

  const carry = (to) => {
    const { g } = scene, walked = walkedTo(inTown(to));
    scene.carried = walked;
    scene.far[g.turn] = g.seats[g.turn].at + walked;
    scene.moving = g.turn;
    scene.hot = wayAt(walked)?.to ?? null;
  };
  // Held at the edge of the window, whoever's being walked takes it along with them.
  useGameLoop({
    running: !plan.whole,
    onStep() {
      const now = hand.current;
      if (!now?.edge || !scene.ways.length) return;
      boxRef.current.scrollLeft += now.edge * 4;
      carry(now.at);
    },
    onDraw() {},
  });

  useEffect(() => () => clearTimeout(opening.current), []);
  const answers = () => !scene.ways.length;
  const down = (event) => {
    if (event.button || hand.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = boxRef.current;
    hand.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop, carrying: seatNear(event), cloth: answers() && onBanner(...inTown(event), life.hang), moved: false };
  };
  const move = (event) => {
    const now = hand.current;
    if (!now) {
      const spotted = inTown(event), cloth = answers() && onBanner(...spotted, life.hang), at = cloth ? -1 : placeAt(...spotted), choice = scene.ways.some((way) => way.to === at);
      if (!reduceMotion && event.pointerType === "mouse") handAt(life, ...spotted, performance.now());
      scene.looking = at < 0 || choice ? null : at;
      if (at >= 0) onLook?.(at);
      if (scene.ways.length) scene.hot = choice ? at : null;
      canvasRef.current.title = about(scene.g, at);
      setNear(seatNear(event) ? "you" : cloth ? "cloth" : at >= 0 ? "place" : null);
      if (reduceMotion) draw();
      return;
    }
    if (now.pointer !== event.pointerId) return;
    const [dx, dy] = [event.clientX - now.x, event.clientY - now.y];
    if (!now.moved && Math.hypot(dx, dy) < STILL) return;
    now.moved = true;
    if (now.cloth) { if (!reduceMotion) tugBanner(life, inTown(event)[0] - dx / zoom, dx / zoom, dy / zoom); } else if (now.carrying) {
      if (!scene.ways.length) return;
      const { clientX, clientY } = event, edge = boxRef.current.getBoundingClientRect();
      now.at = { clientX, clientY };
      now.edge = plan.whole ? 0 : clientX > edge.right - 44 ? 1 : clientX < edge.left + 44 ? -1 : 0;
      carry(now.at);
      if (reduceMotion) draw();
    } else if (!plan.whole || h * scale < HIGH * zoom) Object.assign(boxRef.current, { scrollLeft: now.left - dx, scrollTop: now.top - dy });
  };
  const letGo = (event, drop) => {
    const now = hand.current;
    if (!now || now.pointer !== event.pointerId) return;
    hand.current = null;
    if (!now.moved) return;
    dragged.current = true; // the click that follows isn't a press
    setTimeout(() => { dragged.current = false; });
    if (now.cloth) { if (!reduceMotion && dropBanner(life)) highStreetSound("flap"); return; }
    if (!now.carrying || !scene.ways.length) return;
    const { g } = scene, way = drop ? wayAt(scene.carried) : null;
    scene.moving = null;
    if (way) onPlace(way.to);
    else { scene.carried = 0; scene.far[g.turn] = g.seats[g.turn].at; scene.hot = null; draw(); }
  };
  /** Something pressed: one of the choices at once, and otherwise it answers first, and then the page about it opens. */
  const pressed = (event) => {
    if (dragged.current) return;
    const [x, y] = inTown(event), at = placeAt(x, y);
    clearTimeout(opening.current);
    if (at >= 0 && onChoose?.(at)) return;
    if (!answers()) { if (at >= 0) onPlace(at); return; }
    if (pressLife(life, x, y)) return;
    if (onBanner(x, y, life.hang)) { if (!reduceMotion) { Object.assign(life.banner, { at: x, vy: 150 }); highStreetSound("flap"); } return; }
    if (at < 0) { if (!scene.g && y < 60) setFair((fair + 1) % SKIES.length); return; }
    const sound = pokePlace(life, at, scene.g ?? idle);
    if (sound) highStreetSound(sound);
    onLook?.(at);
    if (reduceMotion) onPlace(at); else opening.current = setTimeout(() => onPlace(at), OPENS * 1000);
  };
  /** The map goes to wherever on it was pressed. */
  const goTo = (event) => {
    const [box, small] = [boxRef.current, mapRef.current.getBoundingClientRect()];
    box.scrollTo({ left: ((event.clientX - small.left) / small.width) * box.scrollWidth - box.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
  };
  return (
    <>
      <div ref={boxRef} className="st-parade-town" style={place(plan.town)} onScroll={reduceMotion ? draw : undefined}>
        <canvas
          ref={canvasRef}
          width={WIDE}
          height={HIGH}
          role="img"
          aria-label={label}
          data-near={near ?? undefined}
          style={{ width: WIDE * zoom, height: HIGH * zoom }}
          onClick={pressed}
          onMouseDown={(event) => event.preventDefault()} // the keys keep the focus
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={(event) => letGo(event, true)}
          onPointerCancel={(event) => letGo(event, false)}
          onPointerLeave={() => { if (hand.current) return; scene.looking = null; life.hand = null; if (scene.ways.length) scene.hot = null; setNear(null); }}
        />
      </div>
      {plan.map ? <canvas ref={mapRef} width={MAP[0]} height={MAP[1]} title="The whole town. Press it to look there." aria-hidden="true" onClick={goTo} className="st-hand st-parade-map" style={place(plan.map)} /> : null}
    </>
  );
}
