import { useState } from "react";
import Choice from "@/components/sparetime/exchange/Choice";
import Change from "@/components/sparetime/exchange/Change";
import PriceLine from "@/components/sparetime/exchange/PriceLine";
import { Lead, Settled } from "@/components/sparetime/exchange/Story";
import { changeIn, isBlank, leadsOn, money, mostToBuy, nextPayday, positionFor, readShares, settledOn } from "@/lib/exchange-simulation";
import { deal, watch } from "@/lib/exchange-store";

const many = (shares) => `${shares.toLocaleString("en-US")} ${shares === 1 ? "share" : "shares"}`;

const SIZES = [["10", "10"], ["50", "50"], ["100", "100"]];

function Deal({ market, company }) {
  const [text, setText] = useState("10");
  const [note, setNote] = useState("");
  const { id, name } = company;
  const { shares: held } = positionFor(market, id);
  const price = market.prices[id], most = mostToBuy(market, id), shares = readShares(text);
  const total = shares ? money(shares * price) : null;
  const act = (side) => {
    const error = deal(side, id, text);
    setNote(error ?? `${side === "buy" ? "Bought" : "Sold"} ${many(shares)} of ${name} for ${total}.`);
  };
  const fill = (value) => { setText(String(value)); setNote(""); };
  const sizes = [...SIZES.filter(([size]) => Number(size) < most || Number(size) < held), ...(most > 0 ? [[String(most), "Most"]] : [])];
  return (
    <section aria-labelledby="exchange-deal" className="st-share-slip">
      <h4 id="exchange-deal">Buy or sell</h4>
      <div className="st-order-line">
        <label htmlFor="exchange-shares">Shares</label>
        <input id="exchange-shares" inputMode="numeric" autoComplete="off" maxLength={9} value={text} onChange={(event) => fill(event.target.value)} />
        <small>{total ? `Comes to ${total}. ` : ""}{money(market.cash)} to spend</small>
      </div>
      {sizes.length ? <Choice label="How many shares" options={sizes} value={text.trim()} onChange={fill} /> : null}
      <div role="group" aria-label="Buy or sell these shares" className="st-bench-keys st-share-hand" data-fill="true">
        <button type="button" onClick={() => act("sell")} disabled={!held} className="st-hand st-button">Sell</button>
        <button type="button" onClick={() => act("buy")} className="st-hand st-button">Buy</button>
      </div>
      <p role="status" className="st-order-error">{note}</p>
      {held > 0 ? <button type="button" onClick={() => fill(held)} className="st-hand st-order-more">Write in all {many(held)} I have</button> : null}
    </section>
  );
}

/** One company: its price, how it's gone, what's being said about it, and a slip for buying or selling it. */
export default function Company({ market, company, headingRef }) {
  const { id, name, sector, description, pays } = company;
  const { shares, averagePrice } = positionFor(market, id);
  const price = market.prices[id], blank = isBlank(market, id), watched = market.watchlist.includes(id);
  const leads = leadsOn(market, market.day).filter(({ companyId }) => companyId === id);
  const settled = settledOn(market, market.day).filter(({ companyId }) => companyId === id);
  const gain = Math.round((price - averagePrice) * shares * 100) / 100;
  return (
    <article className="st-share">
      <header className="st-share-head">
        <div>
          <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">{name}</h3>
          <p className="text-[15px]">{company.ticker} · {sector}</p>
          {blank ? <p className="text-[17px] font-semibold">Its price was left blank today. It should be back tomorrow.</p> : <p className="st-share-price"><span>{money(price)}</span><Change percent={changeIn(market, id).percent} /></p>}
        </div>
        <button type="button" aria-pressed={watched} onClick={() => watch(id, !watched)} className={`st-hand st-button ${watched ? "st-on" : ""}`}>{watched ? "Watching" : "Watch"}</button>
      </header>
      <div className="st-share-line"><PriceLine values={market.history[id]} day={market.day} label={`${name}’s price`} paid={shares ? averagePrice : 0} marks={market.transactions.filter(({ companyId, side }) => companyId === id && side !== "paid")} /></div>
      <div className="st-share-side space-y-4">
        {blank ? null : <Deal key={id} market={market} company={company} />}
        {shares ? (
          <dl className="st-share-have">
            <div><dt>You have</dt><dd>{many(shares)}</dd></div>
            <div><dt>Worth</dt><dd>{money(shares * price)}</dd></div>
            <div><dt>You paid</dt><dd>{money(averagePrice)} each</dd></div>
            <div><dt>Made</dt><dd>{gain === 0 ? "$0.00" : `${gain > 0 ? "+" : "−"}${money(Math.abs(gain))}`}</dd></div>
          </dl>
        ) : null}
      </div>
      <div className="st-share-told space-y-4">
        {leads.length + settled.length ? (
          <section aria-label="In the news">
            <ul className="space-y-4 border-l-2 border-[var(--st-border-strong)] pl-4">
              {settled.map((item) => <Settled key={item.due} item={item} market={market} />)}
              {leads.map((lead) => <Lead key={lead.start} lead={lead} day={market.day} />)}
            </ul>
          </section>
        ) : null}
        <p>{description}{pays ? ` Pays about ${money(price * pays)} for each share every ten days, next on day ${nextPayday(market, company)}.` : ""}</p>
      </div>
    </article>
  );
}
