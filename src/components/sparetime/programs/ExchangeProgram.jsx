import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Board from "@/components/sparetime/exchange/Board";
import Book from "@/components/sparetime/exchange/Book";
import Company from "@/components/sparetime/exchange/Company";
import Floor from "@/components/sparetime/exchange/Floor";
import Paper from "@/components/sparetime/exchange/Paper";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { companyById, money } from "@/lib/exchange-simulation";
import { letDaysPass, loadExchange, ringBell, useExchangeStore } from "@/lib/exchange-store";
import { bellSound } from "@/lib/system-sounds";

const VIEWS = [["board", "The board"], ["paper", "The paper"], ["book", "Your book"]];

/**
 * Sparetime Exchange: a small trading floor, with ten invented companies and play money. One
 * thing is shown at a time: the board, the morning paper, your book, or a company. The day
 * ends when the bell is rung, and nothing moves until then. What is shown is kept in the
 * address, so a refresh stays on it. The market's rules are in exchange-simulation.js.
 */
export default function ExchangeProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const { market, saved } = useExchangeStore();
  const [rungAt, setRungAt] = useState(null);
  const [note, setNote] = useState("");
  const headingRef = useRef(null);
  const bodyRef = useRef(null);
  const moved = useRef(null); // where the focus goes once the next view is up: "heading", or a row on the board
  useEffect(loadExchange, []);

  const company = typeof search.company === "string" ? companyById(search.company) : null;
  const view = search.view === "paper" || search.view === "book" ? search.view : "board";
  const at = company ? company.id : view;
  useEffect(() => {
    if (!moved.current) return;
    const to = moved.current;
    moved.current = null;
    bodyRef.current?.scrollTo({ top: 0 });
    const row = to === "heading" ? null : bodyRef.current?.querySelector(`[data-company="${to}"]`);
    (row ?? headingRef.current)?.focus({ preventScroll: !row });
  }, [at]);

  if (!market) return <ProgramWindow title="Sparetime Exchange" onClose={closeProgram}><div /></ProgramWindow>;

  const show = (next, focus = "heading") => {
    moved.current = focus;
    setNote("");
    navigate({ to: "/program/$programId", params: { programId: "exchange" }, search: next, replace: true, state: true });
  };
  const openCompany = (id) => show(view === "board" ? { company: id } : { view, company: id });
  const ring = () => {
    bellSound();
    setRungAt(Date.now());
    ringBell();
    setNote("");
  };
  const pass = () => {
    bellSound();
    setRungAt(Date.now());
    const stopped = letDaysPass();
    setNote(stopped ? `Stopped for news of ${companyById(stopped).name}.` : "Five days went by.");
  };

  return (
    <ProgramWindow title="Sparetime Exchange" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="48rem">
      <div className="mx-auto w-full max-w-[42rem] space-y-6 text-[16px] leading-relaxed">
        {at === "board" ? <Floor market={market} rungAt={rungAt} /> : null}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={ring} className="st-hand st-button st-button-primary">Ring the bell</button>
            <button type="button" onClick={pass} className="st-hand st-button st-button-quiet">Let five days pass</button>
            <p role="status" className="w-full text-[15px] window-mid:ml-auto window-mid:w-auto window-mid:text-right"><b className="font-semibold">Day {market.day}</b> · {money(market.cash)} to spend{note ? <span className="block text-[var(--st-ink-soft)]">{note}</span> : null}</p>
          </div>
          <nav aria-label="Exchange" className="flex flex-wrap gap-x-5 border-b border-[var(--st-line)]">
            {VIEWS.map(([id, name]) => <button key={id} type="button" aria-current={!company && view === id ? "page" : undefined} onClick={() => (id === at ? null : show(id === "board" ? {} : { view: id }))} className="st-hand st-exchange-tab">{name}</button>)}
          </nav>
        </div>
        {saved ? null : <p role="status">This device isn’t saving, so this market lasts only until you leave.</p>}
        {company ? (
          <Company market={market} company={company} headingRef={headingRef} onBack={() => show(view === "board" ? {} : { view }, view === "board" ? company.id : "heading")} />
        ) : view === "paper" ? (
          <Paper market={market} headingRef={headingRef} onCompany={openCompany} />
        ) : view === "book" ? (
          <Book market={market} headingRef={headingRef} onCompany={openCompany} />
        ) : (
          <Board market={market} onCompany={openCompany} onPaper={() => show({ view: "paper" })} />
        )}
        <p className="border-t border-[var(--st-line)] pt-4 text-sm text-[var(--st-ink-soft)]">Play money, and invented companies. Nothing here follows a real market or teaches you how to use one.</p>
      </div>
    </ProgramWindow>
  );
}
