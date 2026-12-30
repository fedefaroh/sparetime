import { useMemo } from "react";
import { momentSaid } from "@/components/sparetime/exchange/order";
import { dollars, worthSince } from "@/lib/exchange-account";
import { marks } from "@/lib/exchange-chart";

const PRICES = 78, TIMES = 26; // what's kept clear for the amounts, and for the moments

/** What the account has been worth, on the bench's screen: `wide` by `tall`, looking back to `since`. `unit` is how much larger everything's drawn. */
export default function Worth({ account, now, since, wide, tall, unit }) {
  const [w, h] = [wide / unit, tall / unit];
  const minute = Math.floor(now / 60000), line = useMemo(() => worthSince(account, minute * 60000 + 59999 > now ? now : minute * 60000, 80, since), [account, minute, since]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = [...line.map(({ worth }) => worth), account.began], [least, most] = [Math.min(...all), Math.max(...all)], room = Math.max((most - least) * 0.12, account.began * 0.002), [low, high] = [least - room, most + room];
  const from = line[0].t, long = line.at(-1).t - from || 1, right = w - PRICES, foot = h - TIMES;
  const x = (t) => ((t - from) / long) * (right - 8), y = (worth) => ((high - worth) / (high - low)) * foot;
  const points = line.map(({ t, worth }) => `${x(t).toFixed(1)},${y(worth).toFixed(1)}`), began = y(account.began);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={wide} height={tall} role="img" aria-label={`What it’s been worth since ${momentSaid(from)}: from ${dollars(line[0].worth)} to ${dollars(line.at(-1).worth)}. Lowest ${dollars(least)}, highest ${dollars(most)}.`} className="st-ledger-line">
      {marks(low, high, foot, 46).filter((one) => { const at = y(one); return at > 10 && at < foot - 6; }).map((one) => <g key={one}><line x1="0" x2={right} y1={y(one)} y2={y(one)} stroke="#373737" />{Math.abs(y(one) - began) > 17 ? <text x={w - 10} y={y(one) + 4} textAnchor="end" fill="#bdbdbd">{Math.round(one).toLocaleString("en-US")}</text> : null}</g>)}
      <polygon points={`0,${foot} ${points.join(" ")} ${x(line.at(-1).t).toFixed(1)},${foot}`} fill="#ffffff17" />
      <line x1="0" x2={right} y1={began} y2={began} stroke="#a8a8a8" strokeDasharray="2 4" />
      <rect x={right + 4} y={began - 10} width={PRICES - 4} height="20" fill="#454545" /><text x={w - 10} y={began + 4} textAnchor="end" fill="#fff">Began</text>
      <polyline points={points.join(" ")} fill="none" stroke="#f3f3f3" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x(line.at(-1).t)} cy={y(line.at(-1).worth)} r="3.5" fill="#fff" />
      <line x1={right} x2={right} y1="0" y2={h} stroke="#3d3d3d" /><line x1="0" x2={w} y1={foot} y2={foot} stroke="#3d3d3d" />
      <text x="12" y={h - 8} fill="#d0d0d0">{momentSaid(from)}</text><text x={right - 10} y={h - 8} textAnchor="end" fill="#d0d0d0">Now</text>
    </svg>
  );
}
