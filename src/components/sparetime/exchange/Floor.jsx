import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { EXCHANGE_COMPANIES } from "@/lib/exchange-simulation";
import { FLOOR, drawFloor } from "@/lib/exchange-draw";

/** The room itself. The chalk lines are the real last two weeks of each price. */
export default function Floor({ market, rungAt }) {
  const { day, history } = market;
  const draw = useCallback(
    (ctx, palette, t) => drawFloor(ctx, palette, { day, lines: EXCHANGE_COMPANIES.map(({ id }) => history[id].slice(-14)), since: rungAt ? Date.now() - rungAt : null }, t),
    [day, history, rungAt],
  );
  const ref = useArt(draw, true);
  return <canvas ref={ref} width={FLOOR.width} height={FLOOR.height} role="img" aria-label="The trading floor: a blackboard of prices with a clerk on a ladder in front of it, people at the rail, and a brass bell." className="st-floor" />;
}
