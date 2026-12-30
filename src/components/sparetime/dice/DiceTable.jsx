import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { HALF, freeSpot, isMoving, layOut, shake, slideTo, step, throwDie, traySpot } from "@/lib/dice-table";
import { createWell, seenAt, under, wellFor } from "@/lib/dice-well";
import { knockSound } from "@/lib/game-sounds";

const NAMES = ["", "One", "Two", "Three", "Four", "Five", "Six"];
const HOLD = 200; // ms before a press on a die means picking it up, not keeping it
const DRAG = 7; // pixels, for the same
const finish = (dice, tray, table) => {
  for (let i = 0; i < 300 && dice.some(isMoving); i += 1) step(dice, 1 / 60, tray, table);
};
const someWay = () => ({ x: (Math.random() - 0.5) * 500, y: -380 });

/**
 * The well. Press and hold it to pick the dice up and shake them, and let go to throw; the same throw can be made with a
 * key outside. `throws` goes up by one with every throw, and `dice` is already what will be rolled. `onSettled` is called
 * when they have come to rest. With `onKeep`, each die is a button that keeps it back. A die lifts a little to meet the
 * hand. With reduced motion dice simply land.
 */
export default function DiceTable({ plan, part, place, dice, kept, count, throws, rolling, canThrow, onThrow, onSettled, onKeep }) {
  const { reduceMotion } = useSparetime();
  const { well, scale } = plan, tray = Boolean(onKeep || kept);
  const table = useMemo(() => wellFor(well, tray ? Math.max(count, 5) : count, tray), [well, count, tray]);
  const picture = useMemo(() => createWell(well.w, well.h, table, tray, part), [well, table, tray, part]);
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const live = useRef(null); // the dice as they lie, and what the hand is doing
  const screen = useRef(null);
  const [spots, setSpots] = useState([]);
  const latest = useRef({});
  useLayoutEffect(() => {
    latest.current = { onThrow, onSettled, canThrow, tray, reduceMotion, table, picture };
  });

  const paint = useCallback(() => {
    const { context, image, target } = screen.current ?? {};
    if (!context || !live.current) return;
    latest.current.picture.paint(target, live.current.dice, live.current.near);
    context.putImageData(image, 0, 0);
  }, []);
  useLayoutEffect(() => {
    const canvas = canvasRef.current, context = canvas.getContext("2d");
    if (!context) return;
    [canvas.width, canvas.height] = [well.w, well.h];
    const image = context.createImageData(well.w, well.h);
    screen.current = { context, image, target: new Uint32Array(image.data.buffer) };
    paint();
  }, [well, picture, paint]);

  /** Moves everything until it lies still. */
  const run = useCallback(() => {
    const now = live.current;
    if (now.frame) return;
    let before = null;
    let knocked = 0;
    const tick = (time) => {
      const dt = before === null ? 1 / 60 : Math.min(0.05, (time - before) / 1000), { tray: ledge, table: size } = latest.current;
      before = time;
      let knock = 0;
      if (now.hand) {
        const loose = now.dice.filter((die) => !die.kept);
        loose.forEach((die, index) => shake(die, index, loose.length, now.hand, time / 1000));
        if (time - knocked > 95 && loose.length > 1) knock = 0.15 + Math.random() * 0.2;
      }
      for (let i = 0; i < 2; i += 1) knock = Math.max(knock, step(now.dice, dt / 2, ledge, size));
      if (knock > 0.04 && time - knocked > 45) {
        knocked = time;
        knockSound(knock);
      }
      paint();
      if (now.hand || now.dice.some(isMoving)) {
        now.frame = requestAnimationFrame(tick);
        return;
      }
      now.frame = null;
      setSpots(now.dice.map(({ x, y }) => ({ x, y })));
      if (now.thrown) {
        now.thrown = false;
        latest.current.onSettled();
      }
    };
    now.frame = requestAnimationFrame(tick);
  }, [paint]);

  const faces = dice ? dice.join("") : "";
  const keeping = kept ? kept.map(Number).join("") : "";
  useEffect(() => {
    const now = (live.current ??= { dice: [], throws, frame: null, hand: null, push: null, thrown: false, near: -1, table });
    const shown = Array.from({ length: count }, (_, index) => (faces ? Number(faces[index]) : null));
    const isKept = (index) => keeping[index] === "1", again = now.table !== table;
    now.table = table;
    const lay = () => {
      now.dice = layOut(shown, tray, table);
      now.dice.forEach((die, index) => (isKept(index) ? Object.assign(die, traySpot(index, count, table), { kept: true, yaw: 0 }) : null));
    };
    if (now.throws !== throws) {
      now.throws = throws;
      if (now.dice.length !== count || again) lay();
      const push = now.push ?? someWay();
      now.dice.forEach((die, index) => (isKept(index) ? null : throwDie(die, shown[index], push)));
      now.push = null;
      now.thrown = true;
      if (reduceMotion) finish(now.dice, tray, table);
    } else if (now.dice.length !== count || now.faces !== faces || again) lay();
    now.faces = faces;
    now.dice.forEach((die, index) => {
      if (Boolean(die.kept) === isKept(index)) return;
      die.kept = isKept(index);
      slideTo(die, die.kept ? traySpot(index, count, table) : freeSpot(now.dice, index, tray, table));
      if (reduceMotion) finish(now.dice, tray, table);
    });
    setSpots(now.dice.map((die) => ({ x: (die.to ?? die).x, y: (die.to ?? die).y })));
    paint();
    run();
  }, [throws, count, faces, keeping, tray, table, reduceMotion, paint, run]);

  useEffect(() => () => {
    cancelAnimationFrame(live.current?.frame);
    if (live.current) live.current.frame = null;
  }, []);

  // ---- The hand.
  const press = useRef(null);
  const spotOf = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return under(table, ((event.clientX - box.left) / box.width) * well.w, ((event.clientY - box.top) / box.height) * well.h);
  };
  const reachOf = (event) => {
    const { x, y } = spotOf(event), inside = (value, high) => Math.min(high - 34, Math.max(34, value));
    return { x: inside(x, table.width), y: inside(y, table.height) };
  };
  const meet = (event) => {
    const now = live.current;
    if (!now || now.frame || event.pointerType !== "mouse" || reduceMotion) return;
    const at = event.type === "pointerleave" ? null : spotOf(event);
    const near = at ? now.dice.findIndex((die) => Math.hypot(die.x - at.x, die.y - HALF * 0.6 - at.y) < HALF * 1.35) : -1;
    if (near === now.near) return;
    now.near = near;
    paint();
  };
  const pickUp = () => {
    const at = press.current;
    if (!at || at.up) return;
    at.up = true;
    clearTimeout(at.timer);
    at.before = live.current.dice.map((die) => ({ ...die }));
    try {
      boxRef.current.setPointerCapture(at.id);
    } catch {
      // The pointer has already gone.
    }
    if (reduceMotion) return;
    live.current.near = -1;
    live.current.hand = at.spot;
    run();
  };
  const onPointerDown = (event) => {
    if (!canThrow || rolling || press.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    const spot = reachOf(event);
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, spot, trail: [[event.timeStamp, spot]], up: false };
    // With dice to keep, a tap that just misses one mustn't cost a throw: only holding or dragging picks them up.
    if (event.target.closest("button") || (onKeep && dice)) press.current.timer = setTimeout(pickUp, HOLD);
    else pickUp();
  };
  const onPointerMove = (event) => {
    meet(event);
    const at = press.current;
    if (!at || event.pointerId !== at.id) return;
    at.spot = reachOf(event);
    at.trail = [...at.trail.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, at.spot]];
    if (!at.up && Math.hypot(event.clientX - at.x, event.clientY - at.y) > DRAG) pickUp();
    if (at.up && live.current.hand) live.current.hand = at.spot;
  };
  const letGo = (event, thrown) => {
    const at = press.current;
    if (!at || event.pointerId !== at.id) return;
    press.current = null;
    clearTimeout(at.timer);
    if (!at.up) return;
    boxRef.current.dataset.threw = "true"; // the click that follows isn't a choice
    setTimeout(() => boxRef.current && delete boxRef.current.dataset.threw, 60);
    live.current.hand = null;
    if (!thrown) {
      live.current.dice = at.before;
      return;
    }
    const [[from, start]] = at.trail;
    const time = Math.max(16, event.timeStamp - from) / 1000;
    const push = { x: (at.spot.x - start.x) / time, y: (at.spot.y - start.y) / time };
    live.current.push = Math.hypot(push.x, push.y) > 40 ? push : null;
    onThrow();
  };
  useEffect(() => () => clearTimeout(press.current?.timer), []);

  const wide = Math.max(44, HALF * 2.1 * table.k * scale);
  return (
    <div
      ref={boxRef}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerLeave={meet}
      onPointerUp={(event) => letGo(event, true)} onPointerCancel={(event) => letGo(event, false)}
      onClickCapture={(event) => (boxRef.current.dataset.threw ? event.stopPropagation() : null)}
      className="st-dice-well" data-ready={(canThrow && !rolling) || undefined} style={place(well)}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      {onKeep && dice && !rolling
        ? spots.slice(0, dice.length).map(({ x, y }, index) => {
            const at = seenAt(table, x, y, HALF);
            return (
              <button
                key={index} type="button" aria-pressed={kept[index]} aria-label={`${NAMES[dice[index]]}, keep`} onClick={() => onKeep(index)}
                className="st-hand st-dice-well-die" style={{ left: at.x * scale - wide / 2, top: at.y * scale - wide / 2, width: wide, height: wide }}
              />
            );
          })
        : null}
    </div>
  );
}
