import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { carOf, createDrive } from "@/lib/night-drive";
import { createCamera, drawDrive, follow } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { drawParked } from "@/lib/night-drive-parked";
import { findRoad } from "@/lib/night-drive-roads";
import { airOf, skyName } from "@/lib/night-drive-sky";

const ACROSS = 330; // about how many pixels wide it's drawn, whatever its size on screen

/**
 * What you've chosen, as it'll be: the car (one of the six by its id, or one from the Garage) under the lamp, or with `road` on that road, `at` metres
 * round or at its best view, under the sky you picked.
 */
export default function Picture({ car, road = null, at = null, time, weather }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const tick = useRef(0);
  const size = useSize(boxRef);
  const scale = size ? Math.max(1, Math.round(size.width / ACROSS), Math.round(size.height / 150)) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(70, Math.ceil(size.height / scale))] : [320, 130];
  const picture = useMemo(() => new Light(width, height), [width, height]);
  const air = useMemo(() => airOf(time, weather), [time, weather]);
  const scene = useMemo(() => {
    if (!road) return null;
    const drive = createDrive(road, car, at ?? findRoad(road).view);
    const camera = { ...createCamera(), air };
    for (let i = 0; i < 60; i += 1) follow(camera, drive, true);
    return { drive, camera };
  }, [road, car, at, air]);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    if (scene) drawDrive(picture, { ...scene.drive, ticks: tick.current }, scene.camera, { still: reduceMotion, bare: true });
    else drawParked(picture, carOf(car), { tick: tick.current, still: reduceMotion, air });
    picture.show(context);
  }, [picture, scene, car, air, reduceMotion]);
  useEffect(draw, [draw]);
  useGameLoop({ running: !reduceMotion, onStep: () => { tick.current += 1; }, onDraw: draw });
  return (
    <div ref={boxRef} className="st-night-parked relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]">
      <canvas ref={canvasRef} width={width} height={height} role="img" aria-label={`${carOf(car).name}, ${road ? `on ${findRoad(road).name.replace("The", "the")}` : "under the lamp by the last houses"}. ${skyName(time, weather)}`} className="absolute left-0 top-0" style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }} />
    </div>
  );
}
