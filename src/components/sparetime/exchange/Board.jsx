import Change from "@/components/sparetime/exchange/Change";
import { EXCHANGE_COMPANIES, accountValue, changeIn, closedEarly, companyById, isBlank, leadsOn, money, positionFor, settledOn } from "@/lib/exchange-simulation";

/** What happened overnight, in a line or two, on the way to the paper. */
function Morning({ market, onPaper }) {
  const settled = settledOn(market, market.day);
  const fresh = leadsOn(market, market.day).filter(({ start }) => start === market.day || market.day === 1);
  const paid = market.transactions.filter(({ day, side }) => side === "paid" && day === market.day);
  const by = Math.round((accountValue(market) - (market.worth.at(-2) ?? accountValue(market))) * 100) / 100;
  const early = closedEarly(market, market.day);
  return (
    <section aria-labelledby="exchange-morning" className="space-y-2">
      <h3 id="exchange-morning" className="text-[1.25rem] font-semibold">The morning of day {market.day}</h3>
      {market.day === 1 ? <p>You have {money(market.cash)} of play money. Read the paper, buy what you like the look of, then ring the bell to end the day. Nothing moves until you do.</p> : null}
      {early ? <p>Trading ended before the closing bell. Two prices were left blank. They should be back tomorrow.</p> : null}
      {settled.slice(0, 2).map(({ companyId, good, story }) => (
        <p key={companyId}><b className="font-semibold">{companyById(companyId).name}.</b> {good ? story.good : story.bad}</p>
      ))}
      {by && market.day > 1 ? <p>Your book is {by > 0 ? "up" : "down"} {money(Math.abs(by))} on yesterday{paid.length ? `, counting ${money(paid.reduce((sum, { total }) => sum + total, 0))} paid to you by ${paid.map(({ companyId }) => companyById(companyId).name).join(" and ")}` : ""}.</p> : null}
      <button type="button" onClick={onPaper} className="st-hand st-tap underline underline-offset-4">{fresh.length ? `Read the paper: ${fresh.length === 1 ? "one new story" : `${fresh.length} new stories`}` : "Read the paper"}</button>
    </section>
  );
}

/** Today's prices, in chalk. Every row leads to the company. */
export default function Board({ market, onCompany, onPaper }) {
  return (
    <div className="space-y-6">
      <Morning market={market} onPaper={onPaper} />
      <section aria-labelledby="exchange-board">
        <h3 id="exchange-board" className="sr-only">The board</h3>
        <ul className="st-chalk">
          {EXCHANGE_COMPANIES.map(({ id, name, sector }) => {
            const { shares } = positionFor(market, id);
            const blank = isBlank(market, id);
            const watched = market.watchlist.includes(id);
            return (
              <li key={id}>
                <button type="button" data-company={id} onClick={() => onCompany(id)} className="st-hand">
                  <span className="min-w-0">
                    <span className="block font-semibold">{name}</span>
                    <span className="block text-sm text-[var(--st-display-soft)]">{shares ? `You have ${shares.toLocaleString("en-US")}` : sector}{watched ? " · Watching" : ""}</span>
                  </span>
                  <span className="text-right">
                    {blank ? <span className="block text-sm">No price today</span> : <><span className="block text-[17px] tabular-nums">{money(market.prices[id])}</span><Change percent={changeIn(market, id).percent} className="text-sm" /></>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
