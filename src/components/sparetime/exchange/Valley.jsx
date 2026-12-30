import { useEffect, useRef, useState } from "react";
import Board from "@/components/sparetime/exchange/Board";
import Book from "@/components/sparetime/exchange/Book";
import Company from "@/components/sparetime/exchange/Company";
import Floor from "@/components/sparetime/exchange/Floor";
import Paper from "@/components/sparetime/exchange/Paper";
import { companyById, money } from "@/lib/exchange-simulation";
import { letDaysPass, ringBell } from "@/lib/exchange-store";
import { bellSound } from "@/lib/game-sounds";

const VIEWS = [["valley", "The board"], ["paper", "The paper"], ["book", "Your book"]];

/**
 * The valley's own market: ten invented companies and play money. One thing is shown at a time: the board, the morning
 * paper, your book, or a company. The day ends when the bell is rung, and nothing moves until then.
 */
export default function Valley({ market, saved, view, companyId, onShow, style }) {
  const [rungAt, setRungAt] = useState(null);
  const [note, setNote] = useState("");
  const headingRef = useRef(null);
  const bodyRef = useRef(null);
  const moved = useRef(null); // where the focus goes once the next view is up: "heading", or a row on the board
  const left = useRef(null); // the company just looked at, so Back returns to its row
  const company = companyId ? companyById(companyId) : null, at = company ? company.id : view;
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    const to = moved.current ?? left.current;
    moved.current = null;
    left.current = companyId;
    if (!to) return;
    const row = to === "heading" ? null : bodyRef.current?.querySelector(`[data-company="${to}"]`);
    (row ?? headingRef.current)?.focus({ preventScroll: !row });
  }, [at, companyId]);

  const show = (next) => { moved.current = "heading"; setNote(""); onShow(next); };
  const openCompany = (id) => show({ view, company: id });
  const ring = () => { bellSound(); setRungAt(Date.now()); ringBell(); setNote(""); };
  const pass = () => {
    bellSound();
    setRungAt(Date.now());
    const stopped = letDaysPass();
    setNote(stopped ? `Stopped for news of ${companyById(stopped).name}.` : "Five days went by.");
  };
  return (
    <div ref={bodyRef} className="st-valley-paper" style={style}>
      <div className="mx-auto w-full max-w-[42rem] space-y-6 text-[16px] leading-relaxed">
        <h2 className="font-display text-[1.75rem] leading-tight">The valley’s own market</h2>
        {at === "valley" ? <Floor market={market} rungAt={rungAt} /> : null}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={ring} className="st-hand st-button">Ring the bell</button>
            <button type="button" onClick={pass} className="st-hand st-button">Let five days pass</button>
            <p role="status" className="w-full text-[15px]"><b className="font-semibold">Day {market.day}</b> · {money(market.cash)} to spend{note ? <span className="block">{note}</span> : null}</p>
          </div>
          <nav aria-label="The valley’s market" className="flex flex-wrap gap-x-5 border-b border-[var(--st-line)]">
            {VIEWS.map(([id, name]) => <button key={id} type="button" aria-current={!company && view === id ? "page" : undefined} onClick={() => (id === at ? null : show({ view: id }))} className="st-hand st-view-tab">{name}</button>)}
          </nav>
        </div>
        {saved ? null : <p role="status">This device isn’t saving, so this market lasts only until you leave.</p>}
        {company ? <Company market={market} company={company} headingRef={headingRef} />
          : view === "paper" ? <Paper market={market} headingRef={headingRef} onCompany={openCompany} />
            : view === "book" ? <Book market={market} headingRef={headingRef} onCompany={openCompany} />
              : <Board market={market} onCompany={openCompany} onPaper={() => show({ view: "paper" })} />}
        <p className="border-t border-[var(--st-line)] pt-4 text-sm">Play money, and invented companies. Nothing here follows a real market or teaches you how to use one.</p>
      </div>
    </div>
  );
}
