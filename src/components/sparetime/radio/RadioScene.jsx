import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { readPalette } from "@/lib/mothlight-draw";
import { radioLevel } from "@/lib/playback";
import { CANVAS, drawRadio } from "@/lib/radio-draw";
import { DIAL_END } from "@/lib/radio-stations";

const FRAME = 100; // ms

/** The radio and the place its station comes from. It moves only while it plays, and never with reduced motion. */
export default function RadioScene({ station, playing, position, between, moment, inks = null }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const time = useRef(0);

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    const still = reduceMotion || !playing;
    const draw = () =>
      drawRadio(ctx, inks ?? readPalette(), { station: station.id, on: playing, between, position: position / DIAL_END, level: still ? 0.5 : radioLevel(), moment }, time.current);
    draw();
    if (still) return undefined;
    const timer = setInterval(() => {
      time.current += 1;
      draw();
    }, FRAME);
    return () => clearInterval(timer);
  }, [station, playing, position, between, moment, reduceMotion, inks]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS.width}
      height={CANVAS.height}
      role="img"
      aria-label={`A small radio on a shelf, tuned to ${station.name}. ${station.about}`}
      className="block w-full rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)]"
      style={{ imageRendering: "pixelated", aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}
    />
  );
}
