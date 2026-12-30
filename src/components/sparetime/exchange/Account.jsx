import { useEffect, useMemo, useRef, useState } from "react";
import Candles from "@/components/sparetime/exchange/Candles";
import { momentSaid, paidSaid } from "@/components/sparetime/exchange/order";
import { BEGINS, WHY, dollars, freeIn, isOpen, isWaiting, madeBy, partOf, signed, worthOf, worthSince } from "@/lib/exchange-account";
import { beginAccount, endAccount, lookedAt } from "@/lib/exchange-account-saved";
import { instrumentById } from "@/lib/exchange-markets";
import { priced } from "@/lib/exchange-prices";

const STEP = 12, [W, H, PAD] = [640, 150, 6];

/** What the account has been worth, as one line, with where it began ruled across it. */
function Worth({ account, now }) {
  const minute = Math.floor(now / 60000), line = useMemo(() => worthSince(account, minute * 60000 + 59999 > now ? now : minute * 60000), [account, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = [...line.map(({ worth }) => worth), account.began], [low, high] = [Math.min(...all), Math.max(...all)], span = high - low || 1, from = line[0].t, long = line.at(-1).t - from || 1;
  const x = (t) => PAD + ((t - from) / long) * (W - PAD * 2), y = (worth) => (high === low ? H / 2 : H - PAD - ((worth - low) / span) * (H - PAD * 2));
  return (
    <figure className="st-deal-worth">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`What it’s been worth: from ${dollars(account.began)} to ${dollars(line.at(-1).worth)}. Lowest ${dollars(low)}, highest ${dollars(high)}.`}>
        <line x1="0" x2={W} y1={y(account.began)} y2={y(account.began)} stroke="currentColor" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
        <polyline points={line.map(({ t, worth }) => `${x(t)},${y(worth)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <figcaption><span>{momentSaid(from)}</span><span>{high === low ? "No change yet" : `${dollars(low)} to ${dollars(high)}`}</span><span>Now</span></figcaption>
    </figure>
  );
}

/** One trade in the book: what it was, its candles, and what it's made. */
function Entry({ trade, now, onTrade }) {
  const instrument = instrumentById(trade.of), made = madeBy(trade, now);
  return (
    <li>
      <button type="button" onClick={() => onTrade(trade)} className="st-hand st-deal-row">
        <span className="st-deal-what"><b>{instrument.name}</b><small>{isWaiting(trade) ? `Waiting to ${trade.side}${trade.at === null ? " when it opens" : ` at ${priced(instrument, trade.at)}`}` : paidSaid(trade, instrument, priced)}</small><small>{trade.end ? `${WHY[trade.end.why]}, ${momentSaid(trade.end.t)}` : momentSaid(trade.start?.t ?? trade.asked)}</small></span>
        <Candles trade={trade} now={now} />
        <span className="st-deal-made">{isWaiting(trade) ? <b>{dollars(trade.put)}</b> : <><b>{signed(made)}</b><small>{partOf(made, trade.put)}</small></>}</span>
      </button>
    </li>
  );
}

function Opening({ headRef, onOpened }) {
  const [began, setBegan] = useState(BEGINS[2]);
  return (
    <>
      <h2 ref={headRef} tabIndex={-1}>Open a trading account</h2>
      <p>It’s for buying and selling everything on the board, in every market. The money is play money and the prices are simulated, so nothing here touches a real bank or a real market.</p>
      <h3 id="account-begins">Begin with</h3>
      <div role="group" aria-labelledby="account-begins" className="st-bench-keys st-deal-begins" data-fill="true">{BEGINS.map((much) => <button key={much} type="button" aria-pressed={began === much} onClick={() => setBegan(much)} className="st-hand st-button">${much.toLocaleString("en-US")}</button>)}</div>
      <button type="button" onClick={() => { beginAccount(began, Date.now()); onOpened(); }} className="st-hand st-button st-order-hand">Open the account</button>
    </>
  );
}

/** Your portfolio: what it's worth, what's open, what's waiting, and every trade that's over, each with its own candles. */
export default function Account({ account, saved, now, style, onOpened, onTrade }) {
  const headRef = useRef(null), [shown, setShown] = useState(STEP), [ending, setEnding] = useState(false), has = Boolean(account);
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, [has]);
  useEffect(() => () => lookedAt(Date.now()), []); // what's new stays marked until you've been and gone
  const open = account?.trades.filter(isOpen) ?? [], waiting = account?.trades.filter(isWaiting) ?? [], over = account?.trades.filter(({ end }) => end).sort((a, b) => b.end.t - a.end.t) ?? [];
  const list = (id, name, trades) => (trades.length ? <section aria-labelledby={`deals-${id}`}><h3 id={`deals-${id}`}>{name}</h3><ul>{trades.map((trade) => <Entry key={trade.id} trade={trade} now={now} onTrade={onTrade} />)}</ul></section> : null);
  const worth = account ? worthOf(account, now) : 0, made = account ? worth - account.began : 0;
  return (
    <div className="st-valley-paper st-deal-book" style={style}>
      <div>
        {!account ? <Opening headRef={headRef} onOpened={onOpened} /> : (
          <>
            <h2 ref={headRef} tabIndex={-1}><small>Your portfolio is worth</small>{dollars(worth)}</h2>
            <dl><div><dt>Made so far</dt><dd>{signed(made)}</dd></div><div><dt>Free</dt><dd>{dollars(freeIn(account))}</dd></div><div><dt>In trades</dt><dd>{dollars(worth - freeIn(account))}</dd></div></dl>
            {saved ? null : <p role="status">This device isn’t saving, so this account lasts only until you leave.</p>}
            <Worth account={account} now={now} />
            {list("open", "Open", open)}
            {list("waiting", "Waiting", waiting)}
            {list("over", "Closed", over.slice(0, shown))}
            {over.length > shown ? <button type="button" onClick={() => setShown(shown + STEP)} className="st-hand st-button">Show more</button> : null}
            {account.trades.length ? null : <p>No trades yet. Choose something from the board, then press Buy or Sell.</p>}
            <div className="st-deal-end">
              {ending ? <><p>This closes every trade and deletes the account and its history. It can’t be undone.</p><button type="button" onClick={() => { endAccount(); setEnding(false); setShown(STEP); }} className="st-hand st-button">Delete the account</button><button type="button" onClick={() => setEnding(false)} className="st-hand st-button">Keep it</button></> : <button type="button" onClick={() => setEnding(true)} className="st-hand st-order-more">Start again with a new account</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
