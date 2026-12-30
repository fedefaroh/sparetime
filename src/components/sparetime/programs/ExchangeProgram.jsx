import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Account from "@/components/sparetime/exchange/Account";
import Chart from "@/components/sparetime/exchange/Chart";
import Clocks from "@/components/sparetime/exchange/Clocks";
import Keys from "@/components/sparetime/exchange/Keys";
import Rail from "@/components/sparetime/exchange/Rail";
import Quotes from "@/components/sparetime/exchange/Quotes";
import ScreenHead from "@/components/sparetime/exchange/ScreenHead";
import Slip from "@/components/sparetime/exchange/Slip";
import { BLANK, number } from "@/components/sparetime/exchange/order";
import Valley from "@/components/sparetime/exchange/Valley";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { useTicker } from "@/hooks/useTicker";
import { dollars, freeIn, isWaiting, madeBy, pictureOf, signed } from "@/lib/exchange-account";
import { catchUp, loadAccount, moveTrade, useAccount } from "@/lib/exchange-account-saved";
import { drawHall, planHall } from "@/lib/exchange-hall";
import { BOARDS, loadFloor, setDrawings, setFloor, useFloor } from "@/lib/exchange-floor-saved";
import { instrumentById, marketById, statusOf } from "@/lib/exchange-markets";
import { companyById } from "@/lib/exchange-simulation";
import { loadExchange, useExchangeStore, watch } from "@/lib/exchange-store";
import { HOUR } from "@/lib/wood";

const NONE = [];

/**
 * Sparetime Exchange: a trading hall. Four cities, currencies, goods and coins trade by the clock, at prices worked out here
 * (exchange-prices.js), on a chart that can be read, marked and drawn on. The valley's own small market, which moves only when
 * its bell is rung, has a room of its own. A trading account holds play money: orders are written on a slip in the tray where
 * the board was, trades are drawn on the chart, and your account is a screen on the same bench, with your trades and money in trays below. A rail says which
 * of these you're at, and another what the board is showing: the watch list, the markets or your trades. What's being looked at is kept in the address, so a refresh stays on it.
 */
export default function ExchangeProgram() {
  const close = useCloseProgram(), navigate = useNavigate(), openFrom = useOpenFrom("exchange"), search = useSearch({ strict: false });
  const { reduceMotion } = useSparetime();
  const { market: valley, saved } = useExchangeStore(), { floor, saved: kept } = useFloor(), { ready: counted, account, saved: banked } = useAccount();
  const now = useTicker(reduceMotion ? 5000 : 1000);
  const [tool, setTool] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [pointed, setPointed] = useState(null);
  const [moving, setMoving] = useState(null); // a drawing being dragged, before it's put down
  const [order, setOrder] = useState(BLANK); // the slip being written
  const [pulled, setPulled] = useState(null); // a trade's line being dragged: { id, part, p }
  const [called, setCalled] = useState(null); // the city whose clock was just pressed: { id }
  const boardRef = useRef(null);
  useEffect(() => { loadExchange(); loadFloor(); loadAccount(); }, []);
  useEffect(() => { if (now !== null) catchUp(now); }, [now, counted]);

  const company = typeof search.company === "string" && companyById(search.company) ? search.company : null;
  const valleyView = ["valley", "paper", "book"].includes(search.view) ? search.view : company ? "valley" : null;
  const trade = account?.trades.find(({ id }) => id === search.slip) ?? null, side = account && ["buy", "sell"].includes(search.slip) ? search.slip : null;
  const booked = search.view === "account", slip = !valleyView && !booked && Boolean(trade ?? side);
  const view = valleyView || booked ? "sheet" : slip ? "slip" : search.view === "chart" ? "chart" : "board";
  const planOf = useCallback((w, h) => planHall(w, h, w >= 940 && view === "board" ? "chart" : view), [view]);

  const show = (next) => navigate({ to: "/program/$programId", params: { programId: "exchange" }, search: next, replace: true, state: true });
  const open = (id) => { setCalled(null); setTool(null); setChosen(null); setMoving(null); setFloor({ shown: id }); show({ view: "chart" }); };
  // A city's clock brings its prices up and lights their heading until something's opened. A slip lying over the board is put away first, with what's written on it kept.
  const goTo = (id) => { if (slip) show({ view: "chart" }); setFloor({ board: "markets" }); setCalled({ id }); };
  const turnTo = (board) => { if (slip) show({ view: "chart" }); setCalled(null); setFloor({ board }); };
  const keepAnEye = (id) => setFloor(({ watching }) => ({ watching: watching.includes(id) ? watching.filter((one) => one !== id) : [...watching, id] }));
  useEffect(() => {
    if (called) boardRef.current?.querySelector(`[data-market="${called.id}"]`)?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, [called, slip, reduceMotion]);

  /** Buying and selling need an account, so the first press opens one and then comes back to the slip. */
  const deal = (which) => { setTool(null); show(account ? { view: "chart", slip: which } : { view: "account", slip: which }); };
  const openTrade = (one) => {
    setTool(null); setChosen(null); setMoving(null);
    setFloor({ shown: one.of, ...(one.end ? { frame: pictureOf(one, now).frame } : {}) });
    show({ view: "chart", slip: one.id });
  };

  const instrument = floor ? instrumentById(floor.shown) : null, drawings = moving ?? (floor?.drawings[instrument.id] ?? NONE);
  const keep = (next, dragging) => { if (dragging) setMoving(next); else { setMoving(null); setDrawings(instrument.id, next); } };
  const rub = () => { const id = chosen ?? drawings.at(-1)?.id; keep(drawings.filter((one) => one.id !== id)); setChosen(null); };
  const step = (plan) => {
    if (slip) return () => show({ view: "chart" });
    if (company) return () => show({ view: valleyView });
    if (valleyView && valleyView !== "valley") return () => show({ view: "valley" }); // the paper and your book go back on the counter
    if (plan.wide) return view === "sheet" ? () => show({}) : null;
    return view === "board" ? null : () => show({});
  };
  // The board begins where what's on the screen is.
  const ready = Boolean(floor && valley && counted && now !== null), atFirst = useRef(false);
  useEffect(() => {
    const row = boardRef.current?.querySelector(".st-quote[aria-current]");
    if (!ready || atFirst.current) return;
    atFirst.current = true; // only as it opens; after that it stays where it's been left
    if (!row) return;
    (row.closest("section") ?? row).scrollIntoView({ block: "nearest" });
  }, [ready, view]);
  // What the chart shows of your trades: the lines of what's open, waiting or being written, and arrows where each began and ended.
  const mine = useMemo(() => (instrument && account ? account.trades.filter(({ of }) => of === instrument.id) : []), [instrument, account]);
  const deals = useMemo(() => mine.filter(({ start }) => start).map((one) => ({ side: one.side, a: one.start, b: one.end })), [mine]);
  const writing = instrument && account ? (order.of === instrument.id ? order : { ...BLANK, of: instrument.id, put: String(Math.floor(freeIn(account) / 10)) }) : BLANK;
  const lines = now === null ? NONE : mine.filter(({ end }) => !end).flatMap((one) => {
    const on = trade?.id === one.id, where = (part) => (pulled?.id === one.id && pulled.part === part ? pulled.p : one[part]);
    return [
      isWaiting(one) ? { part: "at", p: where("at"), text: `${one.side === "buy" ? "Buy" : "Sell"} ${dollars(one.put)}`, moves: true } : { part: "entry", p: one.start.p, text: `${one.side === "buy" ? "Bought" : "Sold"} ${signed(madeBy(one, now))}`, moves: false },
      { part: "stop", p: where("stop"), text: "Stop", moves: true }, { part: "target", p: where("target"), text: "Target", moves: true },
    ].map((line) => ({ ...line, id: one.id, on }));
  }).concat(side ? [["at", side === "buy" ? "Buy here" : "Sell here"], ["stop", "Stop"], ["target", "Target"]].map(([part, text]) => ({ id: "slip", part, p: writing[part] === null ? null : number(writing[part]), text, moves: true, on: true })) : []).filter(({ p }) => p > 0);
  const pull = (line, p, done) => {
    if (p === null) { if (line.id !== "slip") openTrade(account.trades.find(({ id }) => id === line.id)); return; }
    if (line.id === "slip") { setOrder({ ...writing, [line.part]: p.toFixed(instrument.places) }); return; }
    if (!done) { setPulled({ id: line.id, part: line.part, p }); return; }
    setPulled(null);
    moveTrade(line.id, { [line.part]: p }, Date.now()); // one dropped on the wrong side goes back to where it was
  };
  const past = useMemo(() => (trade?.end ? { id: trade.id, t: trade.end.t } : null), [trade]);

  const heading = booked ? "Exchange, your account" : valleyView ? "Exchange, the valley’s market" : view === "chart" && instrument ? `Exchange, ${instrument.name}` : "Exchange";

  return (
    <Room programId="exchange" title="Sparetime Exchange" heading={heading} planOf={planOf} draw={drawHall} foot={false} onStep={step} onClose={close}>
      {({ plan, place, part }) => {
        if (!ready) return null;
        const paper = HOUR[part].paper, status = statusOf(marketById(instrument.market), now);
        const watched = floor.watching.includes(instrument.id), tab = floor.board ?? (floor.watching.length + valley.watchlist.length ? "watching" : "markets");
        const at = booked ? "account" : valleyView ? "valley" : view === "board" && !plan.wide ? "board" : "chart";
        return (
          <div className="st-trade-hall" data-short={plan.bench?.mode === "one" || undefined} style={{ "--paper": `rgb(${paper} ${paper} ${paper})` }}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /><ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={null} /></div> : null}
            {plan.clocks.length ? <Clocks plan={plan} place={place} now={now} onMarket={goTo} /> : null}
            {plan.rail ? <Rail label="Exchange" items={plan.wide ? [["chart", "Chart"], ["account", "Your account"], ["valley", "The valley"]] : [["board", "Board"], ["chart", "Chart"], ["account", "Account"], ["valley", "Valley"]]} at={at} style={place(plan.rail)} onChange={(id) => show(id === "board" ? {} : { view: id })} /> : null}
            {plan.tabs ? <Rail label="On the board" items={BOARDS} at={slip ? null : tab} style={place(plan.tabs)} onChange={turnTo} /> : null}
            {booked ? <Account account={account} valley={valley} onBook={() => show({ view: "book" })} saved={banked} now={now} onOpened={() => { if (["buy", "sell"].includes(search.slip)) show({ view: "chart", slip: search.slip }); }} onTrade={openTrade} area={plan.area} scale={plan.scale} style={place(plan.area)} /> : null}
            {valleyView ? <Valley market={valley} saved={saved} view={valleyView} companyId={company} still={reduceMotion} part={part} area={plan.area} scale={plan.scale} onShow={show} style={place(plan.area)} /> : null}
            {plan.bench && view !== "sheet" ? (
              <>
                <div className="st-hall-screen" style={place(plan.bench.screen)}>
                  <ScreenHead instrument={instrument} now={now} bar={pointed} frame={floor.frame} status={status} watched={watched} kept={kept} whole={plan.wide} onWatch={() => keepAnEye(instrument.id)} onDeal={plan.wide ? deal : null} />
                  <Chart instrument={instrument} floor={floor} drawings={drawings} tool={tool} chosen={chosen} now={now} open={status.open} unit={plan.scale / 2} onTool={setTool} onChoose={setChosen} onDrawings={keep} onPoint={setPointed} lines={lines} deals={deals} goTo={past} onLine={pull} />
                </div>
                {plan.bench.keys ? <Keys bench={plan.bench} place={place} floor={floor} tool={tool} canRub={drawings.length > 0} onFloor={setFloor} onTool={(id) => { setTool(id); setChosen(null); }} onRub={rub} onDeal={deal} /> : null}
              </>
            ) : null}
            {plan.slip ? <Slip instrument={instrument} trade={trade} side={side} order={writing} account={account} trades={mine.filter(({ end }) => !end)} status={status} now={now} moving={pulled?.id === trade?.id ? pulled : null} headed={Boolean(plan.bench)} style={place(plan.slip)} onOrder={setOrder} onSide={deal} onPlaced={(id) => { setOrder(BLANK); show({ view: "chart", slip: id }); }} onTrade={openTrade} onAccount={() => show({ view: "account" })} onAgain={() => deal(trade.side)} /> : null}
            {plan.board ? <Quotes ref={boardRef} tab={tab} company={company} onWatch={keepAnEye} onWatchLocal={(id) => watch(id, !valley.watchlist.includes(id))} onMarkets={() => turnTo("markets")} now={now} called={called?.id} shown={view !== "sheet" && plan.bench ? instrument.id : null} watching={floor.watching} valley={valley} account={account} on={booked ? "account" : trade?.id ?? null} onAccount={() => show({ view: "account" })} onTrade={openTrade} place={place(plan.board)} onOpen={open} onValley={() => show({ view: "valley" })} onCompany={(id) => show({ view: "valley", company: id })} /> : null}
          </div>
        );
      }}
    </Room>
  );
}
