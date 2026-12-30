import { useEffect, useRef, useState } from "react";
import { momentSaid, number, sizeSaid } from "@/components/sparetime/exchange/order";
import { whenNext } from "@/components/sparetime/exchange/status";
import { WHY, dollars, freeIn, isOpen, isWaiting, madeBy, partOf, rateOf, signed, usual, wouldMake } from "@/lib/exchange-account";
import { closeTrade, moveTrade, placeOrder } from "@/lib/exchange-account-saved";
import { priced, quoteOf } from "@/lib/exchange-prices";

const PARTS = [[0.05, "5%"], [0.1, "10%"], [0.25, "25%"], [1, "All"]];

const share = (free, part) => (part === 1 ? free : Math.floor(free * part)); // whole dollars, or everything

function Choice({ label, options, value, onChange }) {
  return <div role="group" aria-label={label} className="st-bench-keys" data-fill="true">{options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className="st-hand st-button">{name}</button>)}</div>;
}
/** A price that can be there or not: a stop, or a target. */
function Line({ name, value, says, error, onAdd, onDrop, onType, onDone }) {
  const id = `slip-${name.toLowerCase().replace(/ /g, "-")}`;
  return (
    <div className="st-order-line" data-empty={value === null || undefined}>
      <label htmlFor={value === null ? undefined : id}>{name}</label>
      {value === null ? <button type="button" onClick={onAdd} className="st-hand st-button" aria-label={`Add a ${name.toLowerCase()}`}>Add</button> : (
        <>
          <input id={id} inputMode="decimal" autoComplete="off" maxLength={14} value={value} aria-invalid={error || undefined} onChange={(event) => onType(event.target.value)} onBlur={onDone} onKeyDown={(event) => { if (event.key === "Enter" && onDone) { event.preventDefault(); onDone(); } }} />
          {onDrop ? <button type="button" onClick={onDrop} className="st-hand st-order-drop" aria-label={`Take the ${name.toLowerCase()} off`}><span aria-hidden="true">×</span></button> : null}
        </>
      )}
      {value !== null && says ? <small>{says}</small> : null}
    </div>
  );
}

/** An order being written. `order` is what's on it so far; the chart shows the same lines, and moving them there changes it here. */
function Order({ instrument, side, order, account, trades, status, now, onOrder, onSide, onPlaced, onTrade }) {
  const [error, setError] = useState("");
  const { price } = quoteOf(instrument.id, now), free = freeIn(account), rise = side === "buy", put = number(order.put), at = order.at === null ? null : number(order.at), entry = at > 0 ? at : price;
  const change = (next) => { setError(""); onOrder({ ...order, ...next }); };
  const add = (part) => change({ [part]: usual(instrument.id, side, entry, now)[part].toFixed(instrument.places) });
  const makes = (text) => { const p = number(text); return put > 0 && p > 0 ? `${wouldMake(side, put, entry, p) < 0 ? "Loses" : "Makes"} about ${dollars(Math.abs(wouldMake(side, put, entry, p)))}` : ""; };
  const hand = (event) => {
    event.preventDefault();
    const result = placeOrder({ of: instrument.id, side, put, at, stop: order.stop === null ? null : number(order.stop) || 0, target: order.target === null ? null : number(order.target) || 0 }, Date.now());
    if (result.error) setError(result.error); else onPlaced(result.id);
  };
  const verb = rise ? "Buy" : "Sell";
  return (
    <form onSubmit={hand} className="st-order-form" noValidate>
      <Choice label="Buy or sell" options={[["sell", "Sell"], ["buy", "Buy"]]} value={side} onChange={onSide} />
      <p>You make money if {instrument.name} {rise ? "goes up" : "goes down"}.</p>
      {trades.map((trade) => <button key={trade.id} type="button" onClick={() => onTrade(trade)} className="st-hand st-order-have"><span>You {trade.side === "buy" ? "bought" : "sold"} {dollars(trade.put)} already</span><b>{signed(madeBy(trade, now))}</b></button>)}
      <div className="st-order-line">
        <label htmlFor="slip-put">Put in</label>
        <input id="slip-put" inputMode="decimal" autoComplete="off" maxLength={14} value={order.put} onChange={(event) => change({ put: event.target.value })} />
        <small>{put > 0 ? `${sizeSaid(instrument, put / (entry * rateOf(instrument.id, now)))}, ` : ""}{dollars(free)} free</small>
      </div>
      <Choice label="How much of what’s free" options={PARTS} value={PARTS.find(([part]) => put === share(free, part))?.[0]} onChange={(part) => change({ put: String(share(free, part)) })} />
      <Choice label="When" options={[["now", status.open ? "Now" : "When it opens"], ["at", "At a price"]]} value={at === null ? "now" : "at"} onChange={(when) => change({ at: when === "now" ? null : price.toFixed(instrument.places) })} />
      {order.at === null ? null : <Line name="Price" value={order.at} says={`It’s ${priced(instrument, price)} now`} onType={(text) => change({ at: text })} onDrop={() => change({ at: null })} />}
      <Line name="Stop" value={order.stop} says={makes(order.stop)} onAdd={() => add("stop")} onDrop={() => change({ stop: null })} onType={(text) => change({ stop: text })} />
      <Line name="Target" value={order.target} says={makes(order.target)} onAdd={() => add("target")} onDrop={() => change({ target: null })} onType={(text) => change({ target: text })} />
      <div className="st-order-foot"><button type="submit" className="st-hand st-button st-order-hand">{at !== null ? `${verb} at ${at > 0 ? priced(instrument, at) : "a price"}` : status.open ? `${verb} at ${priced(instrument, price)}` : `${verb} when it opens`}</button></div>
      <p role="status" className="st-order-error">{error}</p>
    </form>
  );
}

/** A trade that's been handed in: how it's going, its stop and target, and the way out of it. `moving` is a line being dragged on the chart. */
function Trade({ trade, instrument, status, now, moving, onAccount, onAgain }) {
  const [error, setError] = useState(""), [typed, setTyped] = useState({});
  const made = madeBy(trade, now), waiting = isWaiting(trade), bought = trade.side === "buy", { price } = quoteOf(trade.of, now), entry = trade.start?.p ?? trade.at ?? price;
  const put = (part, value) => { setTyped({}); setError(moveTrade(trade.id, { [part]: value }, Date.now()).error ?? ""); };
  const line = (part, name) => {
    const kept = moving?.part === part ? moving.p : trade[part], text = typed[part] ?? (kept === null ? null : kept.toFixed(instrument.places)), p = number(text), makes = p > 0 ? wouldMake(trade.side, trade.put, entry, p) : 0;
    return <Line name={name} value={text} says={part === "at" ? `It’s ${priced(instrument, price)} now` : p > 0 ? `${makes < 0 ? "Loses" : "Makes"} about ${dollars(Math.abs(makes))}` : ""} onAdd={() => put(part, usual(trade.of, trade.side, price, now)[part])} onDrop={part === "at" ? null : () => put(part, null)} onType={(value) => setTyped({ ...typed, [part]: value })} onDone={() => { if (typed[part] !== undefined) put(part, number(typed[part]) || 0); }} />;
  };
  const leave = () => { const result = closeTrade(trade.id, Date.now()); if (result.error) setError(result.error); else if (waiting) onAccount(); };
  return (
    <div className="st-order-form">
      {waiting ? <p className="st-order-made">{dollars(trade.put)}</p> : <p className="st-order-made">{signed(made)}<small>{partOf(made, trade.put)}</small></p>}
      <dl>
        {waiting ? <div><dt>Asked for</dt><dd>{momentSaid(trade.asked)}</dd></div> : <><div><dt>Put in</dt><dd>{dollars(trade.put)}</dd></div><div><dt>{bought ? "Bought at" : "Sold at"}</dt><dd>{priced(instrument, trade.start.p)}<small>{momentSaid(trade.start.t)}</small></dd></div></>}
        {trade.end ? <div><dt>{WHY[trade.end.why]}</dt><dd>{priced(instrument, trade.end.p)}<small>{momentSaid(trade.end.t)}</small></dd></div> : waiting ? null : <div><dt>Now</dt><dd>{priced(instrument, price)}</dd></div>}
      </dl>
      {trade.end ? <button type="button" onClick={onAgain} className="st-hand st-button st-order-hand">Trade it again</button> : (
        <>
          {waiting && trade.at !== null ? line("at", "Price") : null}
          {line("stop", "Stop")}
          {line("target", "Target")}
          <div className="st-order-foot"><button type="button" onClick={leave} disabled={!waiting && !status.open} className="st-hand st-button st-order-hand">{waiting ? "Take it back" : `Close it at ${priced(instrument, price)}`}</button></div>
          {isOpen(trade) && !status.open ? <p>It can be closed when the market opens.</p> : null}
          {waiting && trade.at === null ? <p>It’s dealt at the first price when the market opens.</p> : null}
        </>
      )}
      <button type="button" onClick={onAccount} className="st-hand st-order-more">See your portfolio</button>
      <p role="status" className="st-order-error">{error}</p>
    </div>
  );
}

/** The order slip, on paper, in the tray where the board was. */
export default function Slip({ instrument, trade, side, now, status, style, headed, ...rest }) {
  const headRef = useRef(null), at = trade?.id ?? side;
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, [at, instrument.id]);
  const name = !trade ? "Order" : trade.end ? "Closed trade" : isWaiting(trade) ? `Waiting to ${trade.side}` : trade.side === "buy" ? "You bought" : "You sold";
  return (
    <section className="st-order-tray" style={style} aria-labelledby="slip-name">
      <div className="st-deal-slip" data-headed={headed || undefined}>
        <h2 ref={headRef} tabIndex={-1} id="slip-name"><small>{name}</small><span>{instrument.name}</span></h2>
        {headed ? null : <p className="st-order-price">{priced(instrument, quoteOf(instrument.id, now).price)}, {whenNext(status, now).replace(/^./, (letter) => letter.toLowerCase())}</p>}
        {trade ? <Trade key={trade.id} trade={trade} instrument={instrument} status={status} now={now} {...rest} /> : <Order instrument={instrument} side={side} status={status} now={now} {...rest} />}
      </div>
    </section>
  );
}
