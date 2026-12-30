import { whenNext } from "@/components/sparetime/exchange/status";
import { whenIs } from "@/lib/exchange-chart";
import { priced, quoteOf } from "@/lib/exchange-prices";

/** Along the top of the screen: what this is, what it costs, and the bar being pointed at. `onDeal` is given where buying and selling have their keys here. */
export default function ScreenHead({ instrument, now, bar, frame, status, watched, kept, onWatch, onDeal, whole }) {
  const { name, about } = instrument, { price, percent, change, high, low, before } = quoteOf(instrument.id, now), say = (value) => priced(instrument, value);
  const way = change === 0 ? "" : change > 0 ? "▲ " : "▼ ";
  return (
    <header className="st-screen-head">
      <h2 title={about}>{name}</h2>
      <p className="st-screen-price"><b>{say(price)}</b> <span>{way}{say(Math.abs(change))} ({Math.abs(percent).toFixed(2)}%)</span></p>
      <div className="st-screen-keys">
        {onDeal ? <><button type="button" onClick={() => onDeal("sell")} className="st-hand">Sell</button><button type="button" onClick={() => onDeal("buy")} className="st-hand">Buy</button></> : null}
        <button type="button" aria-pressed={watched} onClick={onWatch} className="st-hand">{watched ? "Watching" : "Watch"}</button>
      </div>
      <p className="st-screen-says">
        {bar ? <><span>{whenIs(bar.t, frame)}</span>{[["O", bar.o], ["H", bar.h], ["L", bar.l], ["C", bar.c]].map(([letter, value]) => <span key={letter}><i>{letter}</i> {say(value)}</span>)}</> : <><span>{kept ? "Simulated prices" : "Simulated prices. This device isn’t saving"}</span><span>{whenNext(status, now)}</span>{whole ? [["Low", low], ["High", high], ["Day before", before]].map(([name_, value]) => <span key={name_}><i>{name_}</i> {say(value)}</span>) : null}</>}
      </p>
    </header>
  );
}
