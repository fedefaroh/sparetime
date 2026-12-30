import { useMemo } from "react";
import Piece from "@/components/sparetime/notes/Piece";
import { whenNext } from "@/components/sparetime/exchange/status";
import { drawClock } from "@/lib/exchange-hall";
import { MARKETS, minuteIn, statusOf } from "@/lib/exchange-markets";

function CityClock({ market, minute, open, r, size }) {
  const face = useMemo(() => drawClock(r, minute, open), [r, minute, open]);
  return <span className="st-hall-clock" style={{ width: size, height: size }}><Piece key={market} piece={face} /></span>;
}

/** The clocks on the wall: what time it is where people trade, and whether they are. Pressing one goes to its prices. */
export default function Clocks({ plan, place, now, onMarket }) {
  const r = plan.wide ? 18 : 15, size = (r * 2 + 1) * plan.scale;
  return MARKETS.filter(({ clock }) => clock).map((market, i) => {
    const status = statusOf(market, now);
    return (
      <button key={market.id} type="button" onClick={() => onMarket(market.id)} className="st-hand st-hall-city" style={place(plan.clocks[i])}>
        <CityClock market={market.id} minute={minuteIn(market.zone, now)} open={status.open} r={r} size={size} />
        <span><b>{market.name}</b><small>{whenNext(status, now, !plan.wide)}</small></span>
      </button>
    );
  });
}
