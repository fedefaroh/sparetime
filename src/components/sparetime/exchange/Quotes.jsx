import { forwardRef, useState } from "react";
import Eye from "@/components/sparetime/exchange/Eye";
import { LiveSpark, Spark } from "@/components/sparetime/exchange/Spark";
import { whenNext } from "@/components/sparetime/exchange/status";
import { EXCHANGE_COMPANIES, changeIn, companyById, holdings, isBlank, money, positionFor } from "@/lib/exchange-simulation";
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
function Yours({ account, now, on, onAccount }) {
  const worth = account ? worthOf(account, now) : 0;
  return (
    <button type="button" aria-current={on || undefined} onClick={onAccount} className="st-hand st-quote st-quote-yours">
      <span className="st-quote-name"><b>{account ? "Your account" : "Open a trading account"}</b><small>{account ? `${dollars(freeIn(account))} free` : "Play money, for trading here"}</small></span>
      {account ? <span className="st-quote-price"><Flaps>{dollars(worth)}</Flaps><By percent={(worth / account.began - 1) * 100} /></span> : null}
    </button>
  );
}
/** One trade: what went on without you, what's open, or what's waiting. */
const Deal = ({ trade, now, on, onTrade }) => (
  <li>
    <button type="button" aria-current={on || undefined} onClick={() => onTrade(trade)} className="st-hand st-quote">
      <span className="st-quote-name"><b>{instrumentById(trade.of).name}</b><small>{trade.end ? (trade.end.why === "out" ? "Lost what was put in" : `Reached its ${trade.end.why}`) : isWaiting(trade) ? `Waiting to ${trade.side}` : `${trade.side === "buy" ? "Bought" : "Sold"} ${dollars(trade.put)}`}</small></span>
      <span className="st-quote-price">{isWaiting(trade) ? <small>{dollars(trade.put)}</small> : <b>{signed(madeBy(trade, now))}</b>}</span>
    </button>
  </li>
);

/** Something with a price, and an eye to watch it by. `drawn` puts its last few hours in the row. */
function Row({ name, symbol, price, percent, line, on, watched, onOpen, onWatch }) {
  const cost = price === null ? <small>No price today</small> : <Flaps>{price}</Flaps>, by = price === null ? null : <By percent={percent} />;
  return (
    <li data-row="true">
      <Eye name={name} on={watched} onWatch={onWatch} />
      {line ? (
        <button type="button" aria-current={on || undefined} onClick={onOpen} className="st-hand st-quote" data-drawn="true"><b>{name}</b>{cost}<span><small>{symbol}</small>{line}{by ?? <small />}</span></button>
      ) : (
        <button type="button" aria-current={on || undefined} onClick={onOpen} className="st-hand st-quote"><span className="st-quote-name"><b>{name}</b><small>{symbol}</small></span><span className="st-quote-price">{cost}{by}</span></button>
      )}
    </li>
  );
}
function World({ id, now, shown, drawn, watching, onOpen, onWatch }) {
  const instrument = instrumentById(id), { price, percent } = quoteOf(id, now);
  return <Row name={instrument.name} symbol={instrument.symbol} price={priced(instrument, price)} percent={percent} line={drawn ? <LiveSpark id={id} now={now} /> : null} on={id === shown} watched={watching.includes(id)} onOpen={() => onOpen(id)} onWatch={() => onWatch(id)} />;
}
function Local({ id, valley, shown, drawn, onCompany, onWatch }) {
  const { name, ticker } = companyById(id), blank = isBlank(valley, id);
  return <Row name={name} symbol={ticker} price={blank ? null : money(valley.prices[id])} percent={blank ? 0 : changeIn(valley, id).percent} line={drawn ? <Spark values={valley.history[id].slice(-14)} /> : null} on={id === shown} watched={valley.watchlist.includes(id)} onOpen={() => onCompany(id)} onWatch={() => onWatch(id)} />;
}

/** Everything you watch, from the world's markets and the valley's. One whose eye was just shut stays until you look away, so it can be opened again. */
function Watched({ now, shown, watching, valley, onMarkets, ...rest }) {
  const [first] = useState({ world: watching, valley: valley.watchlist }), all = (was, is) => [...was, ...is.filter((id) => !was.includes(id))];
  const [world, local] = [all(first.world, watching), all(first.valley, valley.watchlist)];
  if (!world.length && !local.length) return <div className="st-quotes-none"><p>Nothing is on your watch list yet. Press the eye beside anything in the markets and it’s kept here.</p><button type="button" onClick={onMarkets} className="st-hand">See the markets</button></div>;
  return (
    <>
      {world.length ? <ul aria-label="From the markets">{world.map((id) => <World key={id} id={id} now={now} shown={shown} drawn watching={watching} {...rest} />)}</ul> : null}
      {local.length ? <Group id="watched-valley" name="From the valley" says={`Day ${valley.day}`}>{local.map((id) => <Local key={id} id={id} valley={valley} shown={shown} drawn onCompany={rest.onCompany} onWatch={rest.onWatch} />)}</Group> : null}
    </>
  );
}

/** What you're in: what ended while you were away, what's open and waiting, and your shares in the valley. */
function Trades({ account, valley, now, on, shown, onTrade, onCompany, onMarkets }) {
  const news = account ? newsOf(account) : [], going = account ? account.trades.filter(({ end }) => !end) : [], open = going.filter((trade) => !isWaiting(trade)), waiting = going.filter(isWaiting), mine = holdings(valley);
  const list = (id, name, says, trades) => (trades.length ? <Group id={id} name={name} says={says}>{trades.map((trade) => <Deal key={trade.id} trade={trade} now={now} on={on === trade.id} onTrade={onTrade} />)}</Group> : null);
  if (!news.length && !going.length && !mine.length) return <div className="st-quotes-none"><p>You’re not in any trades. Open something from the markets, then press Buy or Sell.</p><button type="button" onClick={onMarkets} className="st-hand">See the markets</button></div>;
  return (
    <>
      {list("ended", "Ended while you were away", "", news)}
      {list("open", "Open", signed(open.reduce((sum, trade) => sum + madeBy(trade, now), 0)), open)}
      {list("waiting", "Waiting", dollars(waiting.reduce((sum, { put }) => sum + put, 0)), waiting)}
      {mine.length ? <Group id="held" name="In the valley" says={`Day ${valley.day}`}>{mine.map(({ id, name }) => { const { shares, averagePrice } = positionFor(valley, id); return <li key={id}><button type="button" aria-current={id === shown || undefined} onClick={() => onCompany(id)} className="st-hand st-quote"><span className="st-quote-name"><b>{name}</b><small>{shares.toLocaleString("en-US")} at {money(averagePrice)}</small></span><span className="st-quote-price"><b>{signed((valley.prices[id] - averagePrice) * shares)}</b></span></button></li>; })}</Group> : null}
    </>
  );
}

/** The board. `tab` is what's on it: your watch list, everything that's traded with the valley's own market last, or your trades. */
export default forwardRef(function Quotes({ tab, now, called, shown, company, watching, valley, account, on, place, onOpen, onValley, onCompany, onAccount, onTrade, onWatch, onWatchLocal, onMarkets }, ref) {
  return (
    <div className="st-quotes-board" style={place}>
      <Yours account={account} now={now} on={on === "account"} onAccount={onAccount} />
      <div key={tab} ref={ref} className="st-quotes">
        {tab === "watching" ? <Watched now={now} shown={company ?? shown} watching={watching} valley={valley} onMarkets={onMarkets} onOpen={onOpen} onCompany={onCompany} onWatch={(id) => (companyById(id) ? onWatchLocal : onWatch)(id)} /> : null}
        {tab === "trades" ? <Trades account={account} valley={valley} now={now} on={on} shown={company} onTrade={onTrade} onCompany={onCompany} onMarkets={onMarkets} /> : null}
        {tab === "markets" ? (
          <>
            {MARKETS.map((market) => (
              <Group key={market.id} id={market.id} name={market.name} says={whenNext(statusOf(market, now), now)} called={called === market.id}>
                {tradedOn(market.id).map(({ id }) => <World key={id} id={id} now={now} shown={shown} watching={watching} onOpen={onOpen} onWatch={onWatch} />)}
              </Group>
            ))}
            <Group id="valley" name="The valley" says={`Day ${valley.day}, by the bell`}>
              <li><button type="button" onClick={onValley} className="st-hand st-quote"><span className="st-quote-name"><b>The paper, the bell and your book</b><small>{money(valley.cash)} to spend</small></span></button></li>
              {EXCHANGE_COMPANIES.map(({ id }) => <Local key={id} id={id} valley={valley} shown={company} onCompany={onCompany} onWatch={onWatchLocal} />)}
            </Group>
          </>
        ) : null}
      </div>
    </div>
  );
});
