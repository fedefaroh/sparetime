import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { VALLEY, paintValley } from "@/lib/lamplight-draw";
import { HOUSES, PLACES, findHouse } from "@/lib/lamplight-houses";
import { isBegun, isLit, litCount, nextDark } from "@/lib/lamplight-saved";

/** The valley in the dark, and every house in it. All of them are open from the start. */
export default function Valley({ valley, onOpen }) {
  const draw = useCallback((ctx, _, time) => paintValley(ctx, (place, n) => isLit(valley, `${place}-${n + 1}`), time), [valley]);
  const ref = useArt(draw, true);
  const lit = litCount(valley);
  const last = findHouse(valley.at);
  const next = last && isBegun(valley, last) ? last : nextDark(valley, valley.at);
  return (
    <div className="space-y-6">
      <canvas ref={ref} width={VALLEY.width} height={VALLEY.height} aria-hidden="true" className="st-valley" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-[16rem] text-[15px]">
          {lit === 0 ? "The power has gone out all over the valley. Go from house to house and light every room." : lit === HOUSES.length ? "Every window in the valley is lit." : `${lit} of ${HOUSES.length} houses lit.`}
        </p>
        {next ? <button type="button" onClick={() => onOpen(next.id)} className="st-hand st-button st-button-primary">{next === last ? `Back to ${next.name}` : lit || last ? `Go to ${next.name}` : "Start at Fern Cottage"}</button> : null}
      </div>
      {PLACES.map(({ id, name, line, size, houses }) => (
        <section key={id} aria-label={name} className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="font-display text-[1.25rem] leading-tight">{name}</h3>
            <p className="text-sm text-[var(--st-ink-soft)]">{`${line} ${size} by ${size}.`}</p>
          </div>
          <ul className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 window-wide:grid-cols-3">
            {houses.map((house) => (
              <li key={house.id}>
                <button type="button" onClick={() => onOpen(house.id)} className="st-hand st-button flex h-full w-full items-center gap-2 text-left leading-tight" style={{ whiteSpace: "normal", paddingInline: "0.75rem" }}>
                  <span aria-hidden="true" className={`h-3.5 w-3 flex-none border border-[var(--st-ink)] ${isLit(valley, house.id) ? "bg-[#f7f7f7]" : "bg-[#4d4d4d]"}`} />
                  <span className="flex min-w-0 flex-1 flex-col window-wide:flex-row window-wide:items-center window-wide:justify-between">
                    {house.name}
                    <span className="text-sm font-normal text-[var(--st-ink-soft)]">{isLit(valley, house.id) ? "Lit" : isBegun(valley, house) ? "Begun" : ""}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
