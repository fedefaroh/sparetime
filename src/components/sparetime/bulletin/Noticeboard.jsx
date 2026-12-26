import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { BOARD, drawBoard } from "@/lib/bulletin-art";
import { dayPart } from "@/lib/day-part";

/** The board on the hill below Alder Street's mast, at the reader's own hour, with a paper for each recent post. */
export default function Noticeboard({ now, papers }) {
  const part = dayPart(new Date(now));
  const ref = useArt(useCallback((ctx, palette, t) => drawBoard(ctx, palette, { part, papers }, t), [part, papers]), true);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={papers ? "A noticeboard on a hill, with papers pinned to it." : "An empty noticeboard on a hill."}
      width={BOARD.width}
      height={BOARD.height}
      className="block w-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)]"
      style={{ imageRendering: "pixelated", aspectRatio: `${BOARD.width} / ${BOARD.height}` }}
    />
  );
}
