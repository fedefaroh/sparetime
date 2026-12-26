import { useState } from "react";
import Change from "@/components/sparetime/exchange/Change";
import PriceLine from "@/components/sparetime/exchange/PriceLine";
import { Lead, Settled } from "@/components/sparetime/exchange/Story";
import { changeIn, isBlank, leadsOn, money, mostToBuy, nextPayday, positionFor, readShares, settledOn } from "@/lib/exchange-simulation";
import { deal, watch } from "@/lib/exchange-store";

const many = (shares) => `${shares.toLocaleString("en-US")} ${shares === 1 ? "share" : "shares"}`;

function Deal({ market, company }) {
  const [text, setText] = useState("10");
  const [note, setNote] = useState("");
  const { id, name } = company;
  const { shares: held } = positionFor(market, id);
  const price = market.prices[id];
  const most = mostToBuy(market, id);
  const shares = readShares(text);
  const total = shares ? money(shares * price) : null;
  const act = (side) => {
    const error = deal(side, id, text);
    setNote(error ?? `${side === "buy" ? "Bought" : "Sold"} ${many(shares)} of ${name} for ${total}.`);
  };
  const fill = (value) => {
    setText(String(value));
    setNote("");
  };
  return (
    <section aria-labelledby="exchange-deal" className="space-y-3 border-y border-[var(--st-line)] py-4">
      <h4 id="exchange-deal" className="font-semibold">Buy or sell</h4>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="exchange-shares">Shares</label>
        <input id="exchange-shares" inputMode="numeric" autoComplete="off" maxLength={9} value={text} onChange={(event) => fill(event.target.value)} className="h-11 w-28 border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px] tabular-nums" />
        {most > 0 ? <button type="button" onClick={() => fill(most)} className="st-hand st-button st-button-quiet">Most I can buy</button> : null}
        {held > 0 ? <button type="button" onClick={() => fill(held)} className="st-hand st-button st-button-quiet">All I have</button> : null}
      </div>
      <p className="text-sm text-[var(--st-ink-soft)]">{total ? `That comes to ${total}. ` : ""}You have {money(market.cash)} to spend.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => act("buy")} className="st-hand st-button st-button-primary min-w-[6rem]">Buy</button>
        <button type="button" onClick={() => act("sell")} disabled={!held} className="st-hand st-button min-w-[6rem]">Sell</button>
      </div>
      <p role="status" className="min-h-[1.5rem]">{note}</p>
    </section>
  );
}

/** One company: what it does, what is being said about it, its price, and buying or selling it. */
export default function Company({ market, company, headingRef, onBack }) {
  const { id, name, sector, description, pays } = company;
  const { shares, averagePrice } = positionFor(market, id);
  const price = market.prices[id];
  const blank = isBlank(market, id);
  const watched = market.watchlist.includes(id);
  const leads = leadsOn(market, market.day).filter(({ companyId }) => companyId === id);
  const settled = settledOn(market, market.day).filter(({ companyId }) => companyId === id);
  const gain = Math.round((price - averagePrice) * shares * 100) / 100;
  return (
    <article className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-3">← Back</button>
        <button type="button" aria-pressed={watched} onClick={() => watch(id, !watched)} className={`st-hand st-button st-button-quiet ${watched ? "st-on" : ""}`}>{watched ? "Watching" : "Watch"}</button>
      </div>
      <header className="space-y-2">
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">{name}</h3>
        <p>{description}</p>
        <p className="text-sm text-[var(--st-ink-soft)]">{sector}.{pays ? ` Pays about ${money(price * pays)} for each share every ten days, next on day ${nextPayday(market, company)}.` : ""}</p>
      </header>
      {blank ? <p className="text-[17px] font-semibold">Its price was left blank today. It should be back tomorrow.</p> : <p className="flex items-baseline gap-3"><span className="font-display text-[2rem] leading-none tabular-nums">{money(price)}</span><Change percent={changeIn(market, id).percent} /></p>}
      {leads.length + settled.length ? (
        <section aria-label="In the news">
          <ul className="space-y-4 border-l-2 border-[var(--st-border-strong)] pl-4">
            {settled.map((item) => <Settled key={item.due} item={item} market={market} />)}
            {leads.map((lead) => <Lead key={lead.start} lead={lead} day={market.day} />)}
          </ul>
        </section>
      ) : null}
      {shares ? <p>You have {many(shares)}, worth {money(shares * price)}. You paid {money(averagePrice)} each{gain ? `, so you’re ${gain > 0 ? "up" : "down"} ${money(Math.abs(gain))}` : ""}.</p> : null}
      {blank ? null : <Deal key={id} market={market} company={company} />}
      <PriceLine values={market.history[id]} day={market.day} label={`${name}’s price`} marks={market.transactions.filter(({ companyId, side }) => companyId === id && side !== "paid")} />
    </article>
  );
}
