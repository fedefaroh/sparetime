import { useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useAround } from "@/components/sparetime/nightdrive/useAround";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { carOf, createDrive } from "@/lib/night-drive";
import { createCamera, drawDrive, sceneOf } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { drawParked } from "@/lib/night-drive-parked";
import { findRoad } from "@/lib/night-drive-roads";
import { followAround, isAround } from "@/lib/night-drive-seen";
import { airOf, skyName } from "@/lib/night-drive-sky";

const [ACROSS, WIDEST] = [330, 500]; // about how many pixels wide it's drawn, whatever its size on screen, and when it has the whole width of a computer's
const ROOM = 0.84; // stood back a little, so all of the car is in it
const EVERY = 2; // sixtieths of a second between one picture and the next, which is plenty for a car standing still

const FACING = { round: Math.PI - 0.62, back: 6.6, up: 1.5, aside: 0, blinks: false }; // stood in the road in front of it, to one side

/** A car on a road that can be looked at all the way round, ready to be drawn: { drive, camera }. */
function stoodOn(road, car, at, air) {
  const drive = createDrive(road, car, at);
  const camera = { ...createCamera(), air };
  followAround(camera, drive, true);
  return { drive, camera };
}

/**
 * What you've chosen, as it'll be: the car (one of the six by its id, or one from the Garage) under the lamp, or with `road` on that road, `at` metres
 * round or at its best view, under the sky you picked. It's the very place you'll drive, where that can be drawn, and `faced` shows you the front of the car there. `still` is for one that never moves. `className` says how much room it takes.
 */
export default function Picture({ car, road = null, at = null, time, weather, faced = false, still = false, className = "st-night-parked" }) {
  const { reduceMotion: calm } = useSparetime();
  const reduceMotion = calm || still; // a photograph keeps still for everybody
  const roomScale = useContext(RoomScale); // in a room its pixels are the room's, unless it's the real place, which is as fine as it is when you drive
  const whole = Boolean(road) && isAround(road);
  const { world, failed } = useAround(whole ? road : "");
  const real = whole && !failed;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const tick = useRef(0);
  const drawn = useRef(0);
  const size = useSize(boxRef);
  const scale = real ? 1 : roomScale ?? (size ? size.width > 800 ? Math.max(2, Math.round(size.width / WIDEST)) : Math.max(1, Math.min(Math.max(Math.round(size.width / ACROSS), Math.round(size.height / 150)), Math.max(2, Math.round(Math.sqrt(size.width * size.height) / ACROSS)))) : 1);
  const [width, height] = size ? [Math.max(roomScale ? 1 : 120, Math.ceil(size.width / scale)), Math.max(roomScale ? 1 : 70, Math.ceil(size.height / scale))] : [320, 130];
  const picture = useMemo(() => (real ? null : new Light(width, height)), [real, width, height]);
  const air = useMemo(() => airOf(time, weather), [time, weather]);
  const scene = useMemo(() => (road ? (real ? stoodOn : sceneOf)(road, car, at ?? findRoad(road).view, air) : null), [real, road, car, at, air]);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    if (real) {
      if (!world) return; // what was there before stays until this is ready
      const look = { view: faced ? "out" : "behind", stand: faced ? FACING : undefined, still: reduceMotion, shown: "nothing" };
      const canvas = world.draw({ width, height, drive: { ...scene.drive, ticks: tick.current }, camera: scene.camera, look });
      if (canvasRef.current.width !== width || canvasRef.current.height !== height) Object.assign(canvasRef.current, { width, height });
      context.drawImage(canvas, 0, 0);
      return;
    }
    Object.assign(canvasRef.current, { width, height });
    if (scene) drawDrive(picture, { ...scene.drive, ticks: tick.current }, scene.camera, { still: reduceMotion, shown: "nothing", room: ROOM });
    else drawParked(picture, carOf(car), { tick: tick.current, still: reduceMotion, air });
    picture.show(context);
  }, [real, world, faced, width, height, picture, scene, car, air, reduceMotion]);
  useEffect(draw, [draw]);
  useGameLoop({ running: !reduceMotion, onStep: () => { tick.current += 1; }, onDraw: () => {
    if (tick.current - drawn.current < EVERY) return;
    drawn.current = tick.current;
    draw();
  } });
  return (
    <div ref={boxRef} className={`${className} relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]`}>
      <canvas ref={canvasRef} role="img" aria-label={`${carOf(car).name}, ${road ? `on ${findRoad(road).name.replace("The", "the")}` : "under the lamp by the last houses"}. ${skyName(time, weather)}`} className="absolute left-0 top-0" style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }} />
    </div>
  );
}
