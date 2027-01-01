import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { drawShot } from "@/lib/night-drive-develop";
import { partLabel } from "@/lib/night-drive-garage";
import { Light } from "@/lib/night-drive-light";
import { frameOf, placeOf, within } from "@/lib/night-drive-shoot";
import { partAt } from "@/lib/night-drive-workshop";

const FULL = Math.PI * 2;
const FINE = 420_000; // the most pixels it's drawn in while it might be turning
const PRESS = 7; // pixels a finger can wander and still be a press
const REST = 200; // milliseconds after the last change before it's drawn as finely as the photograph
const FALLS = ["rain", "storm", "snow"];
/** The shortest way from one angle to another. */
const between = (from, to) => ((((to - from + Math.PI) % FULL) + FULL) % FULL) - Math.PI;

/**
 * The car, standing where `shot` says: see night-drive-shoot.js. It can be dragged round, or turned with the arrow keys. `view` is { turn }, and a new one
 * turns the car that way; `facing` is a ref kept at which way it's turned. While you're building, `onPart` is called with the part you press. While you're
 * photographing, `onShot` is called with what a drag up or down, or the wheel, changes, the picture has the photograph's shape, and Enter calls `onTake`.
 * Once nothing has moved for a moment, what you see is the photograph you'd get. `thingAt(x, y)`, from 0 to 1 across and down the picture, is which other thing in the room is there, for `onThing`, and `nameOf` what it's called. `prints` are the photographs on the wall, opened, and `children` lie over the picture.
 */
export default function Workshop({ car, label, shot, view, facing, prints, onPart = null, onShot = null, onTake = null, thingAt = null, onThing = null, nameOf = null, canvasRef, children }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const fineRef = useRef(null);
  const drag = useRef(null);
  const now = useRef({ tick: 40, drawn: 40, turn: view.turn, goal: view.turn, queued: null, key: "", room: null, fine: false, rest: null });
  const [tag, setTag] = useState(null); // { name, x, y } under the pointer
  const size = useSize(boxRef);
  const pinned = useMemo(() => prints.filter(Boolean), [prints]);
  const [scale, width, height] = useMemo(() => {
    if (!size?.width || !size.height) return [1, 330, 150];
    const [, , wide, high] = frameOf(shot.frame);
    const ratio = onShot ? Math.min(size.width / wide, size.height / high) : 0;
    const [w, h] = ratio ? [wide * ratio, high * ratio] : [size.width, size.height];
    const step = Math.max(1, Math.round(Math.sqrt((w * h) / FINE) * 2) / 2); // as fine as the road is when you drive, or nearly
    const fill = ratio ? Math.floor : Math.ceil;
    return [step, Math.max(80, fill(w / step)), Math.max(60, fill(h / step))];
  }, [size, shot.frame, onShot]);
  const picture = useMemo(() => new Light(width, height), [width, height]);

  const [fineWide, fineHigh] = frameOf(shot.frame).slice(2);
  /** The same thing at the photograph's own size, over the top of the quick one. */
  const drawFine = () => {
    const context = fineRef.current?.getContext("2d");
    const { turn, goal } = now.current;
    if (!context || Math.abs(between(turn, goal)) > 0.004) return;
    const fine = new Light(fineWide, fineHigh);
    drawShot(fine, car, { ...shot, turn: goal }, { prints: pinned });
    fine.show(context);
    fineRef.current.style.visibility = "visible";
    now.current.fine = true;
  };
  const rough = (current) => {
    clearTimeout(current.rest);
    if (current.fine && fineRef.current) fineRef.current.style.visibility = "hidden";
    current.fine = false;
  };
  /** `falling` is true when only the rain or the snow has moved. */
  const draw = (falling = false) => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const still = now.current;
    const { place, light, time, weather, up, near, aside, low } = shot;
    // The room only has to be drawn again when something other than the car or the weather has changed.
    const key = [width, height, place, light, time, weather, up, near, aside, low, light === "own" ? still.turn.toFixed(3) : ""].join();
    const same = key === still.key && still.wall === pinned;
    still.room = drawShot(picture, car, { ...shot, turn: still.turn }, { tick: still.tick, still: reduceMotion, prints: pinned, kept: same ? still.room : null });
    Object.assign(still, { key, wall: pinned, drawn: still.tick });
    picture.show(context);
    if (falling || !onShot) return;
    rough(still);
    still.rest = setTimeout(() => finest.current(), REST);
  };
  const latest = useRef(draw);
  const finest = useRef(drawFine);
  useLayoutEffect(() => {
    latest.current = draw;
    finest.current = drawFine;
  });
  // A canvas that changes size is emptied, so it's drawn again before anybody sees.
  useLayoutEffect(() => latest.current(), [picture]);
  /** However many things change at once, it's drawn once. */
  const redraw = useCallback(() => {
    now.current.queued ??= requestAnimationFrame(() => {
      now.current.queued = null;
      latest.current();
    });
  }, []);
  useEffect(redraw, [redraw, car, shot, picture, pinned, reduceMotion]);
  useEffect(() => {
    const { current } = now;
    return () => {
      cancelAnimationFrame(current.queued);
      clearTimeout(current.rest);
      current.queued = null;
    };
  }, []);

  const turnTo = useCallback((goal) => {
    now.current.goal = goal;
    facing.current = goal;
    if (reduceMotion) now.current.turn = goal;
    redraw();
  }, [reduceMotion, redraw, facing]);
  const turning = useRef(turnTo);
  useEffect(() => {
    turning.current = turnTo;
  });
  useEffect(() => turning.current(view.turn), [view]);
  const falls = !placeOf(shot.place).road && !placeOf(shot.place).paper && FALLS.includes(shot.weather);
  useGameLoop({
    running: !reduceMotion,
    onStep: () => {
      now.current.tick += 1;
    },
    onDraw: () => {
      const { turn, goal, tick, drawn, fine } = now.current;
      const away = between(turn, goal);
      if (Math.abs(away) > 0.004 && !drag.current) {
        now.current.turn += away * (1 - 0.88 ** Math.max(1, tick - drawn));
        latest.current();
      } else if (falls && !fine && tick - drawn >= 4) latest.current(true);
    },
  });

  // The wheel would scroll the window as well, and only a listener added this way can stop it.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!onShot || !canvas) return undefined;
    const closer = (event) => {
      event.preventDefault();
      onShot((was) => ({ near: within("near", was.near - event.deltaY * 0.002) }));
    };
    canvas.addEventListener("wheel", closer, { passive: false });
    return () => canvas.removeEventListener("wheel", closer);
  }, [onShot, canvasRef]);

  const under = (event) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const [x, y] = [(event.clientX - left) / scale, (event.clientY - top) / scale];
    const part = partAt(car, { width, height, turn: now.current.turn, up: shot.up, near: shot.near, aside: shot.aside, low: shot.low }, x, y);
    const thing = part ? null : thingAt?.(x / width, y / height);
    return part ? { part, name: partLabel(part) } : thing ? { thing, name: nameOf(thing) } : null;
  };
  const point = (event) => {
    const hit = event.pointerType === "mouse" ? under(event) : null;
    const box = boxRef.current.getBoundingClientRect();
    setTag(hit && { ...hit, x: Math.min(box.width - 130, event.clientX - box.left + 14), y: Math.max(4, event.clientY - box.top - 36) });
  };
  const move = (event) => {
    const held = drag.current;
    if (!held) {
      if (onPart) point(event);
      return;
    }
    const [x, y] = [event.clientX - held.x, event.clientY - held.y];
    Object.assign(held, { x: event.clientX, y: event.clientY, far: held.far + Math.abs(x) + Math.abs(y) });
    if (held.far < PRESS) return;
    setTag(null);
    now.current.turn -= (x / (width * scale)) * FULL * 0.85;
    now.current.goal = facing.current = now.current.turn;
    redraw();
    if (onShot && y) onShot((was) => ({ up: within("up", was.up + (y / (height * scale)) * 2.6) }));
  };
  const drop = (event) => {
    const held = drag.current;
    drag.current = null;
    if (!onPart || !held || held.far >= PRESS || event.type !== "pointerup") return;
    const hit = under(event);
    setTag(null);
    if (hit?.part) onPart(hit.part);
    else if (hit) onThing(hit.thing);
  };
  const eighth = (way) => () => turnTo(now.current.goal + (way * Math.PI) / 4);
  const onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowLeft") turnTo(now.current.goal + Math.PI / 8);
    else if (event.key === "ArrowRight") turnTo(now.current.goal - Math.PI / 8);
    else if (onShot && event.key === "ArrowUp") onShot((was) => ({ up: within("up", was.up + 0.1) }));
    else if (onShot && event.key === "ArrowDown") onShot((was) => ({ up: within("up", was.up - 0.1) }));
    else if (onTake && event.key === "Enter" && !event.repeat) onTake();
    else return;
    event.preventDefault();
  };
  return (
    <div ref={boxRef} className="st-night-workshop">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        role="img"
        tabIndex={0}
        aria-label={label}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button) return;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // it's let go already
          }
          drag.current = { x: event.clientX, y: event.clientY, far: 0 };
        }}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
        onPointerLeave={() => setTag(null)}
        className={`select-none ${tag ? "cursor-pointer" : "cursor-grab"} active:cursor-grabbing`}
        style={{ width: width * scale, height: height * scale, touchAction: onShot ? "none" : "pan-y" }}
      />
      {onShot ? <canvas ref={fineRef} width={fineWide} height={fineHigh} aria-hidden="true" className="st-night-fine" style={{ width: width * scale, height: height * scale }} /> : null}
      {tag ? <span aria-hidden="true" className="st-night-tag" style={{ left: tag.x, top: tag.y }}>{tag.name}</span> : null}
      <button type="button" aria-label="Turn it one way" onClick={eighth(1)} className="st-hand st-night-turn left-0"><i aria-hidden="true" /></button>
      <button type="button" aria-label="Turn it the other way" onClick={eighth(-1)} className="st-hand st-night-turn st-night-turn-right"><i aria-hidden="true" /></button>
      {children}
    </div>
  );
}
