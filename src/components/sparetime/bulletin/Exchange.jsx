import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { BOARD, GRAYS, drawExchange } from "@/lib/bulletin-art";

/** The switchboard: a lamp for each resident who is here, and your cord to each one you follow. */
export default function Exchange({ residents, follows }) {
  const state = residents.map(({ handle, on }) => `${on ? 1 : 0}${follows.has(handle) ? 1 : 0}`).join();
  const ref = useArt(useCallback((ctx, _palette, t) => {
    drawExchange(ctx, GRAYS, { lines: state.split(",").map(([on, tied]) => ({ on: on === "1", tied: tied === "1" })) }, t);
  }, [state]), true);
  const on = residents.filter((one) => one.on).length;
  const tied = residents.filter(({ handle }) => follows.has(handle)).length;
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`A switchboard. ${on} of ${residents.length} lamps are lit, and ${tied || "no"} ${tied === 1 ? "cord runs" : "cords run"} from you.`}
      width={BOARD.width}
      height={BOARD.height}
      className="block w-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)]"
      style={{ imageRendering: "pixelated", aspectRatio: `${BOARD.width} / ${BOARD.height}` }}
    />
  );
}
