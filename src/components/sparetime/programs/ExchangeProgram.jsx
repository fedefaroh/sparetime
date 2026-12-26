import { useEffect, useMemo, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { EXCHANGE_COMPANIES, accountValue, advanceMarket, buyShares, companyById, createSimulation, normalizeSimulation, portfolioValue, positionFor, sellShares } from "@/lib/exchange-simulation";

const KEY = "sparetime.exchange.simulation";
const BASE = "st-hand inline-flex min-h-[2.5rem] items-center justify-center border border-[var(--st-border-strong)] px-3 text-sm disabled:cursor-not-allowed disabled:opacity-45";
const OFF = "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";
const BTN = `${BASE} ${OFF}`;
const money = (value) => `$${Number(value).toFixed(2)}`;
const movement = (state, company) => {
  const history = state.history[company.id] ?? [];
  const previous = history.at(-2) ?? company.basePrice;
  const change = state.prices[company.id] - previous;
  return { change, percent: previous ? (change / previous) * 100 : 0 };
};

function readSimulation() {
  try { return normalizeSimulation(JSON.parse(readStoredString(KEY) ?? "null")); } catch { return createSimulation(); }
}

function Chart({ values }) {
  const points = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const path = points.map((value, index) => `${(index / (points.length - 1)) * 100},${95 - ((value - min) / range) * 85}`).join(" ");
  return <svg viewBox="0 0 100 100" role="img" aria-label="Price history chart" className="h-36 w-full"><path d="M 0 95 H 100" stroke="currentColor" opacity=".18" fill="none" /><polyline points={path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function ExchangeProgram() {
  const closeProgram = useCloseProgram();
  const [state, setState] = useState(readSimulation);
  const [screen, setScreen] = useState("market");
  const [selectedId, setSelectedId] = useState(EXCHANGE_COMPANIES[0].id);
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");

  useEffect(() => { writeStoredString(KEY, JSON.stringify(state)); }, [state]);
  useEffect(() => {
    if (state.paused) return undefined;
    const timer = window.setInterval(() => setState((current) => advanceMarket(current, 1)), 8000);
    return () => window.clearInterval(timer);
  }, [state.paused]);

  const selected = companyById(selectedId) ?? EXCHANGE_COMPANIES[0];
  const selectedPosition = positionFor(state, selected.id);
  const selectedMovement = movement(state, selected);
  const watched = useMemo(() => new Set(state.watchlist), [state.watchlist]);
  const shownCompanies = screen === "watchlist" ? EXCHANGE_COMPANIES.filter((company) => watched.has(company.id)) : EXCHANGE_COMPANIES;
  const trade = (side) => {
    const result = side === "buy" ? buyShares(state, selected.id, quantity) : sellShares(state, selected.id, quantity);
    setMessage(result.error ?? `${side === "buy" ? "Bought" : "Sold"} ${quantity} share${Number(quantity) === 1 ? "" : "s"} of ${selected.ticker}.`);
    if (!result.error) setState(result.state);
  };
  const toggleWatch = () => setState((current) => ({ ...current, watchlist: watched.has(selected.id) ? current.watchlist.filter((id) => id !== selected.id) : [...current.watchlist, selected.id] }));

  return (
    <ProgramWindow title="Sparetime Exchange" onClose={closeProgram} desktopWidth="64rem">
      <div className="mx-auto w-full space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--st-line)] pb-4">
          <div><p className="font-display text-[1.6rem]">Sparetime Exchange</p><p className="text-sm text-[var(--st-ink-soft)]">A fictional market for watching, wondering and making simulated decisions.</p></div>
          <div className="text-sm window-wide:text-right"><p>Market day {state.day}</p><p className="text-[var(--st-ink-soft)]">{state.paused ? "Paused" : "Watch mode active"}</p></div>
        </header>
        <nav className="flex flex-wrap gap-2" aria-label="Exchange sections">
          {["market", "watchlist", "portfolio", "activity"].map((id) => <button key={id} type="button" className={`${BASE} ${screen === id ? "st-on" : OFF}`} onClick={() => setScreen(id)} aria-pressed={screen === id}>{id[0].toUpperCase() + id.slice(1)}</button>)}
          <button type="button" className={BTN} onClick={() => setState((current) => ({ ...advanceMarket(current, 1), paused: current.paused }))}>Advance day</button>
          <button type="button" className={BTN} onClick={() => setState((current) => ({ ...current, paused: !current.paused }))}>{state.paused ? "Resume watch" : "Pause watch"}</button>
        </nav>
        <div className="grid gap-5 min-[1240px]:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="min-w-0 space-y-3">
            {screen === "portfolio" ? <Portfolio state={state} /> : screen === "activity" ? <Activity state={state} /> : <>
              <div className="grid gap-3 sm:grid-cols-3"><Metric label="Market index" value={money(EXCHANGE_COMPANIES.reduce((sum, c) => sum + (state.prices[c.id] / c.basePrice) * 100, 0) / EXCHANGE_COMPANIES.length)} /><Metric label="Simulated cash" value={money(state.cash)} /><Metric label="Account value" value={money(accountValue(state))} /></div>
              <div className="overflow-x-auto rounded-[var(--st-radius-lg)] border border-[var(--st-line)]"><table className="w-full text-left text-sm"><thead><tr className="border-b border-[var(--st-line)] text-[var(--st-ink-soft)]"><th className="px-2 py-3 window-wide:p-3">Company</th><th className="hidden p-3 window-wide:table-cell">Sector</th><th className="px-2 py-3 window-wide:p-3">Price</th><th className="px-2 py-3 window-wide:p-3">Today</th><th className="px-2 py-3 window-wide:p-3">Shares</th></tr></thead><tbody>{shownCompanies.map((company) => { const move = movement(state, company); return <tr key={company.id} className="cursor-pointer border-b border-[var(--st-line)] last:border-0 hover:bg-[var(--st-paper-deep)]" onClick={() => { setSelectedId(company.id); setScreen("market"); }}><td className="px-2 py-3 window-wide:p-3"><button type="button" aria-pressed={selected.id === company.id} className="st-hand st-tap text-left"><strong>{company.ticker}</strong><span className="ml-2 underline decoration-[var(--st-line)] underline-offset-4">{company.name}</span></button></td><td className="hidden p-3 text-[var(--st-ink-soft)] window-wide:table-cell">{company.sector}</td><td className="px-2 py-3 window-wide:p-3">{money(state.prices[company.id])}</td><td className={`px-2 py-3 window-wide:p-3 ${move.change >= 0 ? "text-[var(--st-ink)]" : "text-[var(--st-ink-soft)]"}`}>{move.change >= 0 ? "+" : ""}{move.percent.toFixed(2)}%</td><td className="px-2 py-3 window-wide:p-3">{positionFor(state, company.id).shares}</td></tr>; })}</tbody></table></div>
            </>}
          </section>
          <aside className="min-w-0 space-y-4 rounded-[var(--st-radius-lg)] border border-[var(--st-line)] p-4">
            <div className="flex items-start justify-between gap-2"><div><p className="font-display text-xl">{selected.name}</p><p className="text-sm text-[var(--st-ink-soft)]">{selected.ticker} · {selected.sector}</p></div><button type="button" className={BTN} onClick={toggleWatch}>{watched.has(selected.id) ? "Watching" : "Watch"}</button></div>
            <p className="text-sm">{selected.description}</p><div><p className="font-display text-3xl">{money(state.prices[selected.id])}</p><p className="text-sm text-[var(--st-ink-soft)]">{selectedMovement.change >= 0 ? "+" : ""}{selectedMovement.percent.toFixed(2)}% today</p></div>
            <Chart values={state.history[selected.id]} />
            <div className="grid grid-cols-2 gap-2 text-sm"><span>Shares {selectedPosition.shares}</span><span>Avg. {money(selectedPosition.averagePrice)}</span></div>
            <div className="flex gap-2"><input aria-label="Share quantity" className="st-input w-20" inputMode="numeric" min="1" step="1" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} /><button type="button" className={BTN} onClick={() => trade("buy")}>Buy</button><button type="button" className={BTN} onClick={() => trade("sell")}>Sell</button></div>
            {message ? <p role="status" className="text-sm text-[var(--st-ink-soft)]">{message}</p> : null}
          </aside>
        </div>
        <p className="border-t border-[var(--st-line)] pt-3 text-xs text-[var(--st-ink-soft)]">All companies, prices, transactions and currency in Exchange are fictional simulations.</p>
      </div>
    </ProgramWindow>
  );
}

function Metric({ label, value }) { return <div className="rounded-[var(--st-radius-lg)] border border-[var(--st-line)] p-3"><p className="text-xs text-[var(--st-ink-soft)]">{label}</p><p className="font-display text-xl">{value}</p></div>; }
function Portfolio({ state }) { const holdings = EXCHANGE_COMPANIES.filter((company) => positionFor(state, company.id).shares); return <div className="space-y-4"><h2 className="font-display text-2xl">Portfolio</h2><div className="grid gap-3 sm:grid-cols-3"><Metric label="Cash" value={money(state.cash)} /><Metric label="Holdings" value={money(portfolioValue(state))} /><Metric label="Total" value={money(accountValue(state))} /></div>{holdings.length ? <div className="space-y-2">{holdings.map((company) => <div key={company.id} className="flex justify-between border-b border-[var(--st-line)] py-2 text-sm"><span>{company.ticker} · {positionFor(state, company.id).shares} shares</span><span>{money(positionFor(state, company.id).shares * state.prices[company.id])}</span></div>)}</div> : <p className="text-sm text-[var(--st-ink-soft)]">Your portfolio is empty. Select a company to make a simulated purchase.</p>}</div>; }
function Activity({ state }) { return <div className="space-y-4"><h2 className="font-display text-2xl">Activity</h2><div className="space-y-3">{[...state.events].reverse().map((event, index) => <div key={`${event.day}-${event.companyId}-${index}`} className="border-b border-[var(--st-line)] pb-3"><p className="text-sm">Market day {event.day} · {companyById(event.companyId)?.ticker}</p><p className="font-medium">{event.title}</p><p className="text-sm text-[var(--st-ink-soft)]">{event.body}</p></div>)}{[...state.transactions].reverse().map((transaction, index) => <div key={`${transaction.day}-${transaction.companyId}-${index}`} className="border-b border-[var(--st-line)] pb-3 text-sm"><p>Market day {transaction.day} · {transaction.side === "buy" ? "Bought" : "Sold"} {transaction.shares} {companyById(transaction.companyId)?.ticker}</p><p className="text-[var(--st-ink-soft)]">{money(transaction.total)} at {money(transaction.price)} per share</p></div>)}</div>{!state.events.length && !state.transactions.length ? <p className="text-sm text-[var(--st-ink-soft)]">No activity yet. Advance the market or make a simulated trade.</p> : null}</div>; }
