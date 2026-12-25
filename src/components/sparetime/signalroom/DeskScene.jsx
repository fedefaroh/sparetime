import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { readPalette } from "@/lib/mothlight-draw";
import { CANVAS, drawDesk } from "@/lib/signal-draw";

const FRAME = 100; // ms

/** The operator's desk. It moves only while a tape runs, and stays still with reduced motion. */
export default function DeskScene({ playing, piano, cords, turned, night, entries, minutes, level }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const frame = useRef(0);
  const levelNow = useRef(level);
  levelNow.current = level;

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    const draw = () => drawDesk(ctx, readPalette(), { channel: 3, speaker: playing, headphones: !playing, playing, piano, cords, turned, night, entries, minutes, level: playing && !reduceMotion ? levelNow.current() : 0 }, frame.current);
    draw();
    if (!playing || reduceMotion) return undefined;
    const timer = setInterval(() => {
      frame.current += 1;
      draw();
    }, FRAME);
    return () => clearInterval(timer);
  }, [playing, piano, cords, turned, night, entries, minutes, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS.width}
      height={CANVAS.height}
      role="img"
      aria-label="The operator's desk at Alder Street: a receiver, a tape machine, a switchboard, and the door to Studio B."
      className="block w-full rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)]"
      style={{ imageRendering: "pixelated", aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}
    />
  );
}
