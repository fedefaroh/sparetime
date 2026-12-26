import { useState } from "react";
import PriceLine from "@/components/sparetime/exchange/PriceLine";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import { INITIAL_CASH, accountValue, boardValue, companyById, holdings, money, portfolioValue, positionFor } from "@/lib/exchange-simulation";

const STEP = 20;
const DID = { buy: "Bought", sell: "Sold" };

/** What you have, how it has gone, and everything you did. */
export default function Book({ market, headingRef, onCompany }) {
  const [shown, setShown] = useState(STEP);
  const { day, transactions } = market;
  const worth = accountValue(market);
  const mine = holdings(market);
  const lines = [...transactions].reverse();
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">Your book is worth {money(worth)}</h3>
        <p>You began with {money(INITIAL_CASH)}. {money(market.cash)} of this is money, and {money(portfolioValue(market))} is shares.</p>
        {day > 1 ? <p>A little of every company, bought on day 1 and left alone, would be worth {money(boardValue(market))} now, before anything paid out.</p> : null}
      </header>
      <PriceLine values={market.worth} day={day} label="What your book was worth" />
      <section aria-labelledby="book-have" className="space-y-2">
        <h4 id="book-have" className="st-paper-title">What you have</h4>
        {mine.length ? (
          <ul className="divide-y divide-[var(--st-line)]">
            {mine.map(({ id, name }) => {
              const { shares, averagePrice } = positionFor(market, id);
              const gain = Math.round((market.prices[id] - averagePrice) * shares * 100) / 100;
              return (
                <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                  <span><button type="button" onClick={() => onCompany(id)} className="st-hand st-tap text-left font-semibold underline underline-offset-4">{name}</button><span className="block text-sm text-[var(--st-ink-soft)]">{shares.toLocaleString("en-US")} at {money(market.prices[id])}</span></span>
                  <span className="text-right tabular-nums">{money(shares * market.prices[id])}<span className="block text-sm text-[var(--st-ink-soft)]">{gain === 0 ? "What you paid" : `${gain > 0 ? "Up" : "Down"} ${money(Math.abs(gain))}`}</span></span>
                </li>
              );
            })}
          </ul>
        ) : <p>No shares yet. Your money is safe, and a little bored.</p>}
      </section>
      <section aria-labelledby="book-did" className="space-y-2">
        <h4 id="book-did" className="st-paper-title">What you did</h4>
        {lines.length ? (
          <ul className="divide-y divide-[var(--st-line)]">
            {lines.slice(0, shown).map(({ day: on, companyId, side, shares, price, total }, index) => (
              <li key={lines.length - index} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                <span>{side === "paid" ? `${companyById(companyId).name} paid you` : `${DID[side]} ${shares.toLocaleString("en-US")} of ${companyById(companyId).name}`}<span className="block text-sm text-[var(--st-ink-soft)]">Day {on} · {money(price)} a share</span></span>
                <span className="tabular-nums">{money(total)}</span>
              </li>
            ))}
          </ul>
        ) : <p>Nothing, so far.</p>}
        {lines.length > shown ? <button type="button" onClick={() => setShown(shown + STEP)} className="st-hand st-button">Show more</button> : null}
      </section>
      {day > 1 ? <ShareToBulletin from="exchange" share={{ kind: "result", id: "exchange", title: `Day ${day}, worth $${Math.round(worth).toLocaleString("en-US")}`, text: "" }} /> : null}
    </article>
  );
}
