import { useCallback, useEffect, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { makeTablePainter } from "@/lib/dice-draw";
import { TABLE, freeSpot, isMoving, layOut, shake, slideTo, step, throwDie, traySpot } from "@/lib/dice-table";
import { readPalette } from "@/lib/mothlight-draw";
import { knockSound } from "@/lib/system-sounds";

const NAMES = ["", "One", "Two", "Three", "Four", "Five", "Six"];
const HOLD = 200; // ms before a press on a die means picking it up, not keeping it
const DRAG = 7; // pixels, for the same
const finish = (dice, tray) => {
  for (let i = 0; i < 300 && dice.some(isMoving); i += 1) step(dice, 1 / 60, tray);
};
const someWay = () => ({ x: (Math.random() - 0.5) * 500, y: -380 });

/**
 * The table. Press and hold it to pick the dice up and shake them, and let go to throw; the
 * same throw can be made with a button outside. `throws` goes up by one with every throw, and
 * `dice` is already what will be rolled. `onSettled` is called when they have come to rest.
 * With `onKeep`, each die is a button that keeps it back. With reduced motion dice simply land.
 */
export default function DiceTable({ dice, kept, count, throws, rolling, canThrow, onThrow, onSettled, onKeep, sound, children }) {
  const { reduceMotion } = useSparetime();
  const tray = Boolean(onKeep || kept);
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const table = useRef(null); // the dice as they lie, and what the hand is doing
  const [spots, setSpots] = useState([]);
  const latest = useRef({});
  useEffect(() => {
    latest.current = { onThrow, onSettled, canThrow, sound, tray, reduceMotion };
  });

  const paint = useCallback(() => {
    const now = table.current;
    now.paint(canvasRef.current.getContext("2d"), readPalette(), now.dice, latest.current.tray);
  }, []);

  /** Moves everything until it lies still. */
  const run = useCallback(() => {
    const now = table.current;
    if (now.frame) return;
    let before = null;
    let knocked = 0;
    const tick = (time) => {
      const dt = before === null ? 1 / 60 : Math.min(0.05, (time - before) / 1000);
      before = time;
      let knock = 0;
      if (now.hand) {
        const loose = now.dice.filter((die) => !die.kept);
        loose.forEach((die, index) => shake(die, index, loose.length, now.hand, time / 1000));
        if (time - knocked > 95 && loose.length > 1) knock = 0.15 + Math.random() * 0.2;
      }
      for (let i = 0; i < 2; i += 1) knock = Math.max(knock, step(now.dice, dt / 2, latest.current.tray));
      if (knock > 0.04 && time - knocked > 45) {
        knocked = time;
        if (latest.current.sound) knockSound(knock);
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
    const now = (table.current ??= { dice: [], paint: makeTablePainter(), throws, frame: null, hand: null, push: null, thrown: false });
    const shown = Array.from({ length: count }, (_, index) => (faces ? Number(faces[index]) : null));
    const isKept = (index) => keeping[index] === "1";
    if (now.throws !== throws) {
      now.throws = throws;
      if (now.dice.length !== count) now.dice = layOut(shown, tray);
      const push = now.push ?? someWay();
      now.dice.forEach((die, index) => (isKept(index) ? null : throwDie(die, shown[index], push)));
      now.push = null;
      now.thrown = true;
      if (reduceMotion) finish(now.dice, tray);
    } else if (now.dice.length !== count || now.faces !== faces) {
      now.dice = layOut(shown, tray);
      now.dice.forEach((die, index) => (isKept(index) ? Object.assign(die, traySpot(index, count), { kept: true, yaw: 0 }) : null));
    }
    now.faces = faces;
    now.dice.forEach((die, index) => {
      if (Boolean(die.kept) === isKept(index)) return;
      die.kept = isKept(index);
      slideTo(die, die.kept ? traySpot(index, count) : freeSpot(now.dice, index, tray));
      if (reduceMotion) finish(now.dice, tray);
    });
    setSpots(now.dice.map((die) => ({ x: (die.to ?? die).x, y: (die.to ?? die).y })));
    paint();
    run();
  }, [throws, count, faces, keeping, tray, reduceMotion, paint, run]);

  useEffect(() => () => {
    cancelAnimationFrame(table.current?.frame);
    if (table.current) table.current.frame = null;
  }, []);

  // ---- The hand.
  const press = useRef(null);
  const place = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    const near = (value, high) => Math.min(high - 34, Math.max(34, value));
    return { x: near(((event.clientX - box.left) / box.width) * TABLE.width, TABLE.width), y: near(((event.clientY - box.top) / box.height) * TABLE.height, TABLE.height) };
  };
  const pickUp = () => {
    const at = press.current;
    if (!at || at.up) return;
    at.up = true;
    clearTimeout(at.timer);
    at.before = table.current.dice.map((die) => ({ ...die }));
    try {
      boxRef.current.setPointerCapture(at.id);
    } catch {
      // The pointer has already gone.
    }
    if (reduceMotion) return;
    table.current.hand = at.spot;
    run();
  };
  const onPointerDown = (event) => {
    if (!canThrow || rolling || press.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    const spot = place(event);
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, spot, trail: [[event.timeStamp, spot]], up: false };
    if (event.target.closest("button")) press.current.timer = setTimeout(pickUp, HOLD);
    else pickUp();
  };
  const onPointerMove = (event) => {
    const at = press.current;
    if (!at || event.pointerId !== at.id) return;
    at.spot = place(event);
    at.trail = [...at.trail.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, at.spot]];
    if (!at.up && Math.hypot(event.clientX - at.x, event.clientY - at.y) > DRAG) pickUp();
    if (at.up && table.current.hand) table.current.hand = at.spot;
  };
  const letGo = (event, thrown) => {
    const at = press.current;
    if (!at || event.pointerId !== at.id) return;
    press.current = null;
    clearTimeout(at.timer);
    if (!at.up) return;
    boxRef.current.dataset.threw = "true"; // the click that follows isn't a choice
    setTimeout(() => boxRef.current && delete boxRef.current.dataset.threw, 60);
    table.current.hand = null;
    if (!thrown) {
      table.current.dice = at.before;
      return;
    }
    const [[from, start]] = at.trail;
    const time = Math.max(16, event.timeStamp - from) / 1000;
    const push = { x: (at.spot.x - start.x) / time, y: (at.spot.y - start.y) / time };
    table.current.push = Math.hypot(push.x, push.y) > 40 ? push : null;
    onThrow();
  };
  useEffect(() => () => clearTimeout(press.current?.timer), []);

  const ready = canThrow && !rolling;
  return (
    <div
      ref={boxRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => letGo(event, true)}
      onPointerCancel={(event) => letGo(event, false)}
      onClickCapture={(event) => (boxRef.current.dataset.threw ? event.stopPropagation() : null)}
      className={`st-dice-table ${ready ? "is-ready" : ""}`}
    >
      <canvas ref={canvasRef} width={TABLE.width} height={TABLE.height} aria-hidden="true" />
      {onKeep && dice && !rolling
        ? spots.slice(0, dice.length).map(({ x, y }, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={kept[index]}
              aria-label={`${NAMES[dice[index]]}, keep`}
              onClick={() => onKeep(index)}
              className="st-hand st-dice-die"
              style={{ left: `${(x / TABLE.width) * 100}%`, top: `${(y / TABLE.height) * 100}%` }}
            />
          ))
        : null}
      {children}
    </div>
  );
}
