import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Light } from "@/lib/night-drive-light";
import { airOf } from "@/lib/night-drive-sky";
import { drawWorkshop, partAt } from "@/lib/night-drive-workshop";

const FULL = Math.PI * 2;
const PRESS = 6; // pixels a finger can wander and still be a press
/** The shortest way from one angle to another. */
const between = (from, to) => ((((to - from + Math.PI) % FULL) + FULL) % FULL) - Math.PI;

/**
 * The car in the Garage. It can be dragged round, and pressing a part of it calls `onPart` with where that
 * part is on the bench. `view` is { turn }, and a new one turns the car that way. `facing` is a ref kept at which way it's turned.
 */
export default function Workshop({ car, words, view, facing, time, weather, onPart }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const now = useRef({ tick: 0, turn: view.turn, goal: view.turn });
  const size = useSize(boxRef);
  const scale = size ? Math.max(1, Math.round(size.height / 150)) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(80, Math.ceil(size.height / scale))] : [330, 150];
  const picture = useMemo(() => new Light(width, height), [width, height]);
  const air = useMemo(() => airOf(time, weather), [time, weather]);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawWorkshop(picture, car, { turn: now.current.turn, tick: now.current.tick, still: reduceMotion, air });
    picture.show(context);
  }, [picture, car, air, reduceMotion]);
  const turnTo = useCallback((goal) => {
    now.current.goal = goal;
    facing.current = goal;
    if (reduceMotion) now.current.turn = goal;
    draw();
  }, [reduceMotion, draw, facing]);
  const latest = useRef(turnTo);
  useEffect(() => {
    latest.current = turnTo;
  });
  useEffect(() => latest.current(view.turn), [view]);
  useEffect(draw, [draw]);
  useGameLoop({
    running: !reduceMotion,
    onStep: () => {
      now.current.tick += 1;
      if (!drag.current) now.current.turn += between(now.current.turn, now.current.goal) * 0.12;
    },
    onDraw: draw,
  });

  const drop = (event) => {
    const held = drag.current;
    drag.current = null;
    if (!held || held.far > PRESS || event.type !== "pointerup") return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const part = partAt(car, { width, height, turn: now.current.turn }, (event.clientX - left) / scale, (event.clientY - top) / scale);
    if (part) onPart(part);
  };
  const eighth = (way) => () => turnTo(now.current.goal + (way * Math.PI) / 4);
  return (
    <div ref={boxRef} className="st-night-workshop relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        role="img"
        aria-label={`${car.name} in the Garage. ${words}`}
        onPointerDown={(event) => {
          if (event.button) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          drag.current = { x: event.clientX, far: 0 };
        }}
        onPointerMove={(event) => {
          const held = drag.current;
          if (!held) return;
          const moved = event.clientX - held.x;
          held.x = event.clientX;
          held.far += Math.abs(moved);
          if (held.far > PRESS) turnTo((now.current.turn -= (moved / (width * scale)) * FULL * 0.8));
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="absolute left-0 top-0 cursor-grab select-none active:cursor-grabbing"
        style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }}
      />
      <button type="button" aria-label="Turn it one way" onClick={eighth(1)} className="st-hand st-button absolute bottom-2 left-2"><span aria-hidden="true">←</span></button>
      <button type="button" aria-label="Turn it the other way" onClick={eighth(-1)} className="st-hand st-button absolute bottom-2 right-2"><span aria-hidden="true">→</span></button>
    </div>
  );
}
