import { useCallback, useMemo } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { WORTH } from "@/lib/dice-point";
import { LANES, PASSING, createSea } from "@/lib/dice-sea";

/** The sea past the table, and the numbers boats wait on, cut into its far edge. `landedAt` is when the last throw came to rest, and `rolling` whether one is on its way. */
export default function Sea({ plan, part, place, game, rolling, landedAt }) {
  const { reduceMotion } = useSparetime(), { view, lanes } = plan, { out, dice, last } = game;
  const sea = useMemo(() => createSea(view.w, view.h, part), [view.w, view.h, part]);
  const paint = useCallback((target, now) => {
    const since = rolling || landedAt === null || reduceMotion ? null : now - landedAt;
    sea.paint(target, { out, dice, last }, since, now / 100);
    return since !== null && since < PASSING;
  }, [sea, out, dice, last, rolling, landedAt, reduceMotion]);
  return (
    <>
      <div style={place(view)}><Picture box={view} scale={plan.scale} paint={paint} idle={6} still={reduceMotion} /></div>
      <ul aria-label="Numbers" className="st-sea-lanes" style={place(lanes)}>
        {LANES.map((number) => <li key={number} data-out={out.includes(number) || undefined}><b>{number}</b> <small>{number === 7 ? "fog" : `+${WORTH[number]}`}</small>{out.includes(number) ? <span className="sr-only">, a boat is waiting</span> : null}</li>)}
      </ul>
    </>
  );
}
