import Change from "@/components/sparetime/exchange/Change";
import { Spark } from "@/components/sparetime/exchange/Spark";
import { EXCHANGE_COMPANIES, accountValue, changeIn, closedEarly, companyById, isBlank, leadsOn, money, positionFor, settledOn } from "@/lib/exchange-simulation";

/** What happened overnight, in a line or two, on the way to the paper. */
function Morning({ market, onPaper }) {
  const settled = settledOn(market, market.day);
  const fresh = leadsOn(market, market.day).filter(({ start }) => start === market.day || market.day === 1);
  const paid = market.transactions.filter(({ day, side }) => side === "paid" && day === market.day);
  const by = Math.round((accountValue(market) - (market.worth.at(-2) ?? accountValue(market))) * 100) / 100;
  const early = closedEarly(market, market.day);
  return (
    <section aria-label={`The morning of day ${market.day}`} className="st-market-morning">
      {market.day === 1 ? <p>You have {money(market.cash)} of play money. Read the Ledger, buy what you like the look of, then ring the bell to end the day. Nothing moves until you do.</p> : null}
      {early ? <p>Trading ended before the closing bell. Two prices were left blank. They should be back tomorrow.</p> : null}
      {settled.slice(0, 2).map(({ companyId, good, story }) => (
        <p key={companyId}><b className="font-semibold">{companyById(companyId).name}.</b> {good ? story.good : story.bad}</p>
      ))}
      {by && market.day > 1 ? <p>Your book is {by > 0 ? "up" : "down"} {money(Math.abs(by))} on yesterday{paid.length ? `, counting ${money(paid.reduce((sum, { total }) => sum + total, 0))} paid to you by ${paid.map(({ companyId }) => companyById(companyId).name).join(" and ")}` : ""}.</p> : null}
      {fresh.length ? <button type="button" onClick={onPaper} className="st-hand">{fresh.length === 1 ? "One new story" : `${fresh.length} new stories`} in the Ledger</button> : null}
    </section>
  );
}

/** Today's prices, in chalk, each with its last two weeks drawn beside it. Every row leads to the company. */
export default function Board({ market, onCompany, onPaper }) {
  return (
    <>
      <Morning market={market} onPaper={onPaper} />
      <ul aria-label="Prices" className="st-market-prices">
        {EXCHANGE_COMPANIES.map(({ id, name, sector }) => {
          const { shares } = positionFor(market, id), blank = isBlank(market, id);
          return (
            <li key={id}>
              <button type="button" data-company={id} onClick={() => onCompany(id)} className="st-hand">
                <span><b>{name}</b><small>{shares ? `You have ${shares.toLocaleString("en-US")}` : sector}{market.watchlist.includes(id) ? ", watching" : ""}</small></span>
                <Spark values={market.history[id].slice(-14)} />
                <span>{blank ? <small>No price today</small> : <><b>{money(market.prices[id])}</b><small><Change percent={changeIn(market, id).percent} /></small></>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
