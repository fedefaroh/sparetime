import { useMemo } from "react";
import { pictureOf } from "@/lib/exchange-account";
import { indexOf, frameLength } from "@/lib/exchange-chart";

const [W, H, STEP, SKY] = [300, 92, 6, 12]; // fifty bars, each five wide

/** A trade's own stretch of candles, printed in ink: open ones rose, solid ones fell. The arrows are where it began and ended. */
export default function Candles({ trade, now }) {
  const minute = Math.floor(now / 60000), { bars, frame } = useMemo(() => pictureOf(trade, minute * 60000 + 59000), [trade, minute]);
  const prices = bars.flatMap(({ h, l }) => [h, l]), at = trade.start ?? null, [low, high] = [Math.min(...prices, at?.p ?? Infinity), Math.max(...prices, at?.p ?? -Infinity)];
  const y = (p) => Math.round(SKY + ((high - p) / (high - low || 1)) * (H - SKY * 2)), x = (i) => i * STEP + 2, length = frameLength(frame);
  const spot = ({ t, p }) => [Math.round(x(Math.max(0, Math.min(bars.length - 1, indexOf(bars, t, length))))), y(p)];
  const arrow = ([ax, ay], up) => <path d={up ? `M${ax} ${ay + 1}l5 6h-3v4h-4v-4h-3z` : `M${ax} ${ay - 1}l5 -6h-3v-4h-4v4h-3z`} fill="currentColor" stroke="var(--paper)" strokeWidth="1" paintOrder="stroke" />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="st-deal-candles">
      <g shapeRendering="crispEdges">
        {bars.map(({ t, o, h, l, c }, i) => { const [top, bottom] = [y(Math.max(o, c)), y(Math.min(o, c))]; return <g key={t}><rect x={x(i)} y={y(h)} width="1" height={Math.max(1, y(l) - y(h))} fill="currentColor" /><rect x={x(i) - 2} y={top} width="5" height={Math.max(1, bottom - top)} fill="currentColor" />{c >= o && bottom - top > 2 ? <rect x={x(i) - 1} y={top + 1} width="3" height={bottom - top - 2} fill="var(--paper)" /> : null}</g>; })}
      </g>
      {at ? <line x1={spot(at)[0]} y1={spot(at)[1]} x2={trade.end ? spot(trade.end)[0] : W} y2={trade.end ? spot(trade.end)[1] : spot(at)[1]} stroke="currentColor" strokeDasharray="2 3" /> : null}
      {trade.end ? arrow(spot(trade.end), trade.side !== "buy") : null}
      {at ? arrow(spot(at), trade.side === "buy") : null}
    </svg>
  );
}
