import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Instrument from "@/components/sparetime/clock/Instrument";
import Board from "@/components/sparetime/exchange/Board";
import Book from "@/components/sparetime/exchange/Book";
import Company from "@/components/sparetime/exchange/Company";
import Paper from "@/components/sparetime/exchange/Paper";
import Cut from "@/components/sparetime/home/Cut";
import { companyById, money } from "@/lib/exchange-simulation";
import { letDaysPass, ringBell } from "@/lib/exchange-store";
import { drawBell, drawBook, drawClerk, drawDay, drawMarket, drawPaper, planMarket } from "@/lib/exchange-valley";
import { bellSound } from "@/lib/game-sounds";

const SWINGS = 2600; // ms the bell swings for
const NAMES = { paper: ["The Ledger", "Ledger"], book: ["Your book", "Book"], days: ["Let five days pass", "Five days"], bell: ["Ring the bell", "Ring"] };

/**
 * The valley's own market: ten invented companies and play money, in a room of its own. Prices are chalked on the blackboard,
 * where the paper, your book and a company are opened too; the things on the counter are pressed. The day ends when the bell
 * is rung, and nothing moves until then.
 */
export default function Valley({ market, saved, view, companyId, still, part, area, scale, onShow, style }) {
  const [rungAt, setRungAt] = useState(null);
  const [note, setNote] = useState("");
  const headingRef = useRef(null), bodyRef = useRef(null);
  const moved = useRef(null); // where the focus goes once the next view is up: "heading", or a row on the board
  const left = useRef(null); // the company just looked at, so Back returns to its row
  const company = companyId ? companyById(companyId) : null, at = company ? company.id : view, { day } = market;
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    const to = moved.current ?? left.current;
    moved.current = null;
    left.current = companyId;
    if (!to) return;
    const row = to === "heading" ? null : bodyRef.current?.querySelector(`[data-company="${to}"]`);
    (row ?? headingRef.current)?.focus({ preventScroll: !row });
  }, [at, companyId]);
  useEffect(() => {
    if (rungAt === null) return undefined;
    const over = setTimeout(() => setRungAt(null), SWINGS);
    return () => clearTimeout(over);
  }, [rungAt]);

  const plan = useMemo(() => planMarket(area.w, area.h, at !== "valley"), [area.w, area.h, at]);
  const place = ({ x, y, w, h }) => ({ position: "absolute", left: x * scale, top: y * scale, width: w * scale, height: h * scale });
  const room = useCallback(() => drawMarket(plan, part), [plan, part]);
  const clerk = useCallback((_, n) => drawClerk({ blink: n % 23 === 22, up: rungAt !== null || (n % 61 > 52) ? 1 : 0 }), [rungAt]);
  const bell = useCallback((t) => { const since = t - rungAt; return drawBell(plan.thing, rungAt === null || still || since > SWINGS ? 0 : Math.sin(since / 110) * (1 - since / SWINGS)); }, [plan.thing, rungAt, still]);
  const things = { paper: useCallback(() => drawPaper(plan.thing), [plan.thing]), book: useCallback(() => drawBook(plan.thing), [plan.thing]), days: useCallback(() => drawDay(plan.thing, day), [plan.thing, day]), bell };

  const show = (next) => { moved.current = "heading"; setNote(""); onShow(next); };
  const openCompany = (id) => show({ view, company: id });
  const ring = () => { bellSound(); setRungAt(Date.now()); ringBell(); setNote(""); };
  const pass = () => {
    bellSound();
    setRungAt(Date.now());
    const stopped = letDaysPass();
    setNote(stopped ? `Stopped for news of ${companyById(stopped).name}.` : "Five days went by.");
  };
  const reading = (id) => view === id && !company;
  const press = { paper: () => show({ view: reading("paper") ? "valley" : "paper" }), book: () => show({ view: reading("book") ? "valley" : "book" }), days: pass, bell: ring };
  const onPaper = !company && view !== "valley";
  return (
    <div className="st-market" data-shape={plan.shape} style={style}>
      <div className="st-market-room"><Instrument draw={room} scale={scale} /></div>
      {plan.clerk ? <div className="st-market-clerk" style={place({ ...plan.clerk, w: 46, h: (plan.shape === "tall" ? plan.board.y - 1 : plan.counters[0].y - 1) - plan.clerk.y })}><Instrument draw={clerk} scale={scale} every={still ? 0 : 170} /></div> : null}
      <section aria-label="The blackboard" className="st-market-board" style={place(plan.chalk)}>
        <header>
          {at === "valley" ? <h2 ref={headingRef} tabIndex={-1}>The valley’s market</h2> : <button type="button" onClick={() => show({ view: company ? view : "valley" })} className="st-hand">{company && view !== "valley" ? NAMES[view][0] : "All prices"}</button>}
          <p role="status"><b>Day {day}</b><span>{money(market.cash)} free</span></p>
        </header>
        <p role="status" className="st-market-note">{note}</p>
        <div ref={bodyRef} className={onPaper ? "st-market-sheet" : "st-market-chalk"}>
          {saved ? null : <p role="status">This device isn’t saving, so this market lasts only until you leave.</p>}
          {company ? <Company market={market} company={company} headingRef={headingRef} />
            : view === "paper" ? <Paper market={market} headingRef={headingRef} onCompany={openCompany} />
              : view === "book" ? <Book market={market} headingRef={headingRef} onCompany={openCompany} />
                : <Board market={market} onCompany={openCompany} onPaper={() => show({ view: "paper" })} />}
          <p className="st-market-small">Play money, and invented companies. Nothing here follows a real market or teaches you how to use one.</p>
        </div>
      </section>
      <div role="group" aria-label="On the counter">
        {plan.cells.map(({ id, foot, ...cell }) => (
          <button key={id} type="button" onClick={press[id]} aria-label={NAMES[id][0]} aria-pressed={id === "paper" || id === "book" ? reading(id) : undefined} className="st-hand st-market-thing" style={place(cell)}>
            <span aria-hidden="true" style={{ bottom: (cell.y + cell.h - foot) * scale }}><Instrument draw={things[id]} scale={scale} every={id === "bell" && rungAt !== null && !still ? 50 : 0} /></span>
            <span aria-hidden="true" style={{ height: plan.front * scale }}><Cut room={cell.w * scale - 8} short={NAMES[id][1]}>{NAMES[id][0]}</Cut></span>
          </button>
        ))}
      </div>
    </div>
  );
}
