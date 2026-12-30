import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { GRAYS } from "@/lib/bulletin-art";
import { unpacked } from "@/lib/bulletin-shares";

const SIDE = 32;

/** A drawing or pattern made in Sparetime, on its own paper. */
export default function Drawing({ cells, label }) {
  const ref = useArt(useCallback((ctx) => {
    ctx.fillStyle = GRAYS.surface;
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = GRAYS.ink;
    unpacked(cells).forEach((on, i) => on && ctx.fillRect(i % SIDE, Math.floor(i / SIDE), 1, 1));
  }, [cells]), false);
  return <canvas ref={ref} role="img" aria-label={label} width={SIDE} height={SIDE} className="block aspect-square w-full border border-[var(--st-ink)]" style={{ imageRendering: "pixelated" }} />;
}
