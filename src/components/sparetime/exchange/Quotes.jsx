import { forwardRef } from "react";
import { whenNext } from "@/components/sparetime/exchange/status";
import { EXCHANGE_COMPANIES, changeIn, isBlank, money } from "@/lib/exchange-simulation";
import { MARKETS, instrumentById, statusOf, tradedOn } from "@/lib/exchange-markets";
import { dollars, freeIn, isWaiting, madeBy, newsOf, signed, worthOf } from "@/lib/exchange-account";
import { priced, quoteOf } from "@/lib/exchange-prices";

/** A price on flaps. A flap turns only when what's on it changes. */
function Flaps({ children: text }) {
  const letters = [...text];
  return (
    <span className="st-flaps">
      <span className="sr-only">{text}</span>
      {letters.map((letter, i) => <i key={`${letters.length - i}${letter}`} aria-hidden="true" data-thin={letter === "." || letter === "," || undefined}>{letter}</i>)}
    </span>
  );
}
const By = ({ percent }) => {
  const by = Math.abs(percent).toFixed(2);
  return by === "0.00" ? <small>0.00%</small> : <small><span aria-hidden="true">{percent > 0 ? "▲" : "▼"} {by}%</span><span className="sr-only">{percent > 0 ? "up" : "down"} {by} percent</span></small>;
};

const Group = ({ id, name, says, called, children }) => <section aria-labelledby={`quotes-${id}`} data-market={id} data-called={called || undefined}><h2 id={`quotes-${id}`}>{name}<small>{says}</small></h2><ul>{children}</ul></section>;

/** Your account, always in sight at the top of the board. */
function Portfolio({ account, now, on, onAccount }) {
  const worth = account ? worthOf(account, now) : 0;
  return (
    <button type="button" aria-current={on || undefined} onClick={onAccount} className="st-hand st-quote st-quote-yours">
      <span className="st-quote-name"><b>{account ? "Portfolio" : "Open a trading account"}</b><small>{account ? `${dollars(freeIn(account))} free` : "Play money, for trading here"}</small></span>
      {account ? <span className="st-quote-price"><Flaps>{dollars(worth)}</Flaps><By percent={(worth / account.began - 1) * 100} /></span> : null}
    </button>
  );
}
/** What went on without you, and what's open now. */
const Deal = ({ trade, now, on, onTrade }) => (
  <li>
    <button type="button" aria-current={on || undefined} onClick={() => onTrade(trade)} className="st-hand st-quote">
      <span className="st-quote-name"><b>{instrumentById(trade.of).name}</b><small>{trade.end ? (trade.end.why === "out" ? "Lost what was put in" : `Reached its ${trade.end.why}`) : isWaiting(trade) ? `Waiting to ${trade.side}` : `${trade.side === "buy" ? "Bought" : "Sold"} ${dollars(trade.put)}`}</small></span>
      <span className="st-quote-price">{isWaiting(trade) ? <small>{dollars(trade.put)}</small> : <b>{signed(madeBy(trade, now))}</b>}</span>
    </button>
  </li>
);
function Row({ id, now, on, onOpen }) {
  const instrument = instrumentById(id), { price, percent } = quoteOf(id, now);
  return (
    <li>
      <button type="button" aria-current={on || undefined} onClick={() => onOpen(id)} className="st-hand st-quote">
        <span className="st-quote-name"><b>{instrument.name}</b><small>{instrument.symbol}</small></span>
        <span className="st-quote-price"><Flaps>{priced(instrument, price)}</Flaps><By percent={percent} /></span>
      </button>
    </li>
  );
}

/** The board: everything that's traded, by where, with the valley's own market last. */
export default forwardRef(function Quotes({ now, called, shown, watching, valley, account, on, place, onOpen, onValley, onCompany, onAccount, onTrade }, ref) {
  const trades = account ? [...newsOf(account), ...account.trades.filter(({ end }) => !end)] : [];
  return (
    <div className="st-quotes-board" style={place}>
    <Portfolio account={account} now={now} on={on === "account"} onAccount={onAccount} />
    <div ref={ref} className="st-quotes">
      {trades.length ? <Group id="yours" name="Your trades" says="">{trades.map((trade) => <Deal key={trade.id} trade={trade} now={now} on={on === trade.id} onTrade={onTrade} />)}</Group> : null}
      {watching.length ? <Group id="watching" name="Watching" says="">{watching.map((id) => <Row key={id} id={id} now={now} on={id === shown} onOpen={onOpen} />)}</Group> : null}
      {MARKETS.map((market) => (
        <Group key={market.id} id={market.id} name={market.name} says={whenNext(statusOf(market, now), now)} called={called === market.id}>
          {tradedOn(market.id).map(({ id }) => <Row key={id} id={id} now={now} on={id === shown} onOpen={onOpen} />)}
        </Group>
      ))}
      {valley ? (
        <Group id="valley" name="The valley" says={`Day ${valley.day}, by the bell`}>
          <li><button type="button" onClick={onValley} className="st-hand st-quote"><span className="st-quote-name"><b>The paper, the bell and your book</b><small>{money(valley.cash)} to spend</small></span></button></li>
          {EXCHANGE_COMPANIES.map(({ id, name, ticker }) => (
            <li key={id}>
              <button type="button" onClick={() => onCompany(id)} className="st-hand st-quote">
                <span className="st-quote-name"><b>{name}</b><small>{ticker}</small></span>
                {isBlank(valley, id) ? <span className="st-quote-price"><small>No price today</small></span> : <span className="st-quote-price"><Flaps>{money(valley.prices[id])}</Flaps><By percent={changeIn(valley, id).percent} /></span>}
              </button>
            </li>
          ))}
        </Group>
      ) : null}
    </div>
    </div>
  );
});
