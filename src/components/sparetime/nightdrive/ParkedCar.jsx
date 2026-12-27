import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Light } from "@/lib/night-drive-light";
import { drawParked } from "@/lib/night-drive-parked";

const ACROSS = 330; // about how many pixels wide it's drawn, whatever its size on screen

/** The car under the lamp by the last houses, in the rain. */
export default function ParkedCar({ car }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const tick = useRef(0);
  const size = useSize(boxRef);
  const scale = size ? Math.max(1, Math.round(size.width / ACROSS), Math.round(size.height / 150)) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(70, Math.ceil(size.height / scale))] : [320, 130];
  const picture = useMemo(() => new Light(width, height), [width, height]);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawParked(picture, car, { tick: tick.current, still: reduceMotion });
    picture.show(context);
  }, [picture, car, reduceMotion]);
  useEffect(draw, [draw]);
  useGameLoop({ running: !reduceMotion, onStep: () => { tick.current += 1; }, onDraw: draw });
  return (
    <div ref={boxRef} className="st-night-parked relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]">
      <canvas ref={canvasRef} width={width} height={height} role="img" aria-label={`${car.name}, under the lamp by the last houses, in the rain`} className="absolute left-0 top-0" style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }} />
    </div>
  );
}
