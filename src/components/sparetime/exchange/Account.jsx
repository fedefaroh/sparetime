import { useEffect, useMemo, useRef, useState } from "react";
import Candles from "@/components/sparetime/exchange/Candles";
import Worth from "@/components/sparetime/exchange/Worth";
import Cut from "@/components/sparetime/home/Cut";
import { momentSaid, paidSaid } from "@/components/sparetime/exchange/order";
import { BEGINS, WHY, dollars, freeIn, isOpen, isWaiting, madeBy, partOf, signed, spreadOf, worthAt, worthOf } from "@/lib/exchange-account";
import { beginAccount, endAccount, lookedAt } from "@/lib/exchange-account-saved";
import { instrumentById } from "@/lib/exchange-markets";
import { priced } from "@/lib/exchange-prices";
import { accountValue, money } from "@/lib/exchange-simulation";
import { drawCoins } from "@/lib/exchange-valley";
import { pieceUrl } from "@/lib/piece";

const SPANS = [["day", "Day"], ["week", "Week"], ["all", "All"]], LONG = { day: 86400000, week: 7 * 86400000, all: Infinity };
const STEP = 12, HEADED = 58; // the screen's head, before Sparetime's larger pictures double it up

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

/** Where the money is: rolls of coins in the grooves of a cashier's tray, each as long as its part of the whole. */
function Money({ account, valley, now, scale, onBook, onEnd }) {
  const [ending, setEnding] = useState(false), coins = useMemo(() => pieceUrl(drawCoins(9)), []);
  return (
    <div className="st-purse">
      <ul style={{ "--coins": coins, "--coin": `${6 * scale}px ${9 * scale}px` }}>{spreadOf(account, now).map(({ name, much, part }) => <li key={name}><b>{name}</b><span>{dollars(much)}<small>{part < 0.01 ? "Under 1" : Math.round(part * 100)}%</small></span><i aria-hidden="true"><i style={{ width: `${part * 100}%` }} /></i></li>)}</ul>
      <p>The valley’s market has a separate {money(accountValue(valley))}.</p>
      {ending ? <div className="st-purse-end"><p>This closes every trade and deletes the account and its history. It can’t be undone.</p><button type="button" onClick={onEnd} className="st-hand st-button">Delete the account</button><button type="button" onClick={() => setEnding(false)} className="st-hand st-button">Keep it</button></div> : <div className="st-purse-end"><button type="button" onClick={onBook} className="st-hand st-order-more">See your book</button><button type="button" onClick={() => setEnding(true)} className="st-hand st-order-more">Start a new account</button></div>}
    </div>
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

/**
 * Your account, on the bench: a screen with what it's worth, slips for every trade in a tray, and the money in another. Where
 * there isn't room for both trays, the money takes its turn with the trades.
 */
export default function Account({ account, valley, saved, now, area, scale, style, onOpened, onTrade, onBook }) {
  const headRef = useRef(null), [shown, setShown] = useState(STEP), [chosen, setChosen] = useState(null), [back, setBack] = useState("all"), has = Boolean(account);
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, [has]);
  useEffect(() => () => lookedAt(Date.now()), []); // what's new stays marked until you've been and gone
  if (!account) return <div className="st-ledger" data-shape="none" style={style}><div className="st-ledger-tray"><div className="st-deal-slip st-deal-book"><div><Opening headRef={headRef} onOpened={onOpened} /></div></div></div></div>;
  const [w, h] = [area.w * scale, area.h * scale], shape = w >= 620 && h >= 330 * (scale / 2) ? "wide" : h < 330 ? "low" : "tall";
  const sets = { open: account.trades.filter(isOpen), waiting: account.trades.filter(isWaiting), over: account.trades.filter(({ end }) => end).sort((a, b) => b.end.t - a.end.t) };
  const tabs = [["open", "Open"], ["waiting", "Waiting"], ["over", "Closed"], ...(shape === "wide" ? [] : [["money", "Money"]])];
  const at = tabs.some(([id]) => id === chosen) ? chosen : ["open", "waiting", "over"].find((id) => sets[id].length) ?? "open", list = sets[at] ?? [];
  const worth = worthOf(account, now), made = worth - account.began, midnight = new Date(now).setHours(0, 0, 0, 0), many = account.opened < now - LONG.day;
  const head = HEADED * (scale / 2), wide = shape === "low" ? Math.floor(w * 0.5) : w, tall = shape === "low" ? h : Math.round(h * (shape === "wide" ? 0.47 : 0.4));
  const said = [["Free", dollars(freeIn(account))], ["In trades", dollars(worth - freeIn(account))], ...(account.opened < midnight ? [["Today", signed(worth - worthAt(account, midnight))]] : [])];
  const purse = <Money account={account} valley={valley} now={now} scale={scale} onBook={onBook} onEnd={() => { endAccount(); setChosen(null); setShown(STEP); }} />;
  const NONE = { open: "Nothing open. Choose something from the board, then press Buy or Sell.", waiting: "Nothing waiting. An order for a price that hasn’t come yet waits here.", over: "Nothing closed yet." };
  return (
    <div className="st-ledger" data-shape={shape} style={style}>
      <section aria-labelledby="account-worth" className="st-ledger-screen" style={{ height: tall }}>
        <header style={{ height: head }}>
          <h2 id="account-worth" ref={headRef} tabIndex={-1}><small>Your account is worth</small>{dollars(worth)}</h2>
          <p><b>{signed(made)}</b><small>{partOf(made, account.began)}{shape === "wide" ? " since you began" : ""}</small></p>
          {many ? <div role="group" aria-label="How far back">{SPANS.map(([id, name]) => <button key={id} type="button" aria-pressed={back === id} onClick={() => setBack(id)} className="st-hand">{name}</button>)}</div> : null}
        </header>
        <Worth account={account} now={now} since={Math.floor(now / 60000) * 60000 - LONG[back]} unit={scale / 2} wide={wide - scale * 2} tall={tall - head - 34 * (scale / 2) - scale * 2} />
        <dl>{said.map(([name, much]) => <div key={name}><dt>{name}</dt><dd>{much}</dd></div>)}</dl>
      </section>
      <section aria-label="Your trades" className="st-ledger-trades">
        <div role="group" aria-label="Which to show" className="st-bench-keys" data-fill="true">{tabs.map(([id, name]) => <button key={id} type="button" aria-pressed={at === id} onClick={() => setChosen(id)} className="st-hand st-button">{name}{sets[id]?.length ? <span>{sets[id].length}</span> : null}</button>)}</div>
        <div className="st-ledger-tray" data-bare={at === "money" || undefined}>
          {saved ? null : <p role="status">This device isn’t saving, so this account lasts only until you leave.</p>}
          {at === "money" ? purse : list.length ? <ul>{(at === "over" ? list.slice(0, shown) : list).map((trade) => <Entry key={trade.id} trade={trade} now={now} onTrade={onTrade} />)}</ul> : <p>{NONE[at]}</p>}
          {at === "over" && list.length > shown ? <button type="button" onClick={() => setShown(shown + STEP)} className="st-hand st-button">Show more</button> : null}
        </div>
      </section>
      {shape === "wide" ? <section aria-labelledby="account-money" className="st-ledger-money"><h3 id="account-money"><Cut>Where the money is</Cut></h3>{purse}</section> : null}
    </div>
  );
}
