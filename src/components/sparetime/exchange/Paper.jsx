import { Lead, Settled } from "@/components/sparetime/exchange/Story";
import { SMALL_NEWS } from "@/lib/exchange-companies";
import { closedEarly, companyById, leadsOn, records, settledOn } from "@/lib/exchange-simulation";

const tally = ({ right, all }) => (all ? `right ${right} ${right === 1 ? "time" : "times"} out of ${all}` : "nothing settled yet");

/** The Valley Ledger: what was settled overnight, what is still being waited for, and who to believe. */
export default function Paper({ market, headingRef, onCompany }) {
  const { day } = market;
  const settled = settledOn(market, day);
  const leads = leadsOn(market, day);
  const early = closedEarly(market, day);
  const { ledger, rail } = records(market);
  return (
    <article className="space-y-6">
      <header className="st-paper-head">
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[2rem] leading-tight outline-none">The Valley Ledger</h3>
        <p className="text-sm">Day {day}. One penny.</p>
      </header>
      {early ? (
        <section className="space-y-2">
          <h4 className="text-[1.25rem] font-semibold leading-snug">The market closed early</h4>
          <p>Trading ended before the closing bell. The last printed sheet showed four prices unchanged and two left blank: {early.blank.map((id) => companyById(id).name).join(" and ")}. A statement expected before closing did not arrive.</p>
        </section>
      ) : null}
      <section aria-labelledby="ledger-settled" className="space-y-3">
        <h4 id="ledger-settled" className="st-paper-title">Settled overnight</h4>
        {settled.length ? <ul className="space-y-4">{settled.map((item) => <Settled key={item.companyId} item={item} market={market} onCompany={onCompany} />)}</ul> : <p>Nothing. It was a quiet night.</p>}
      </section>
      <section aria-labelledby="ledger-waiting" className="space-y-3">
        <h4 id="ledger-waiting" className="st-paper-title">Still to be settled</h4>
        {leads.length ? <ul className="space-y-5">{leads.map((lead) => <Lead key={lead.companyId} lead={lead} day={day} onCompany={onCompany} />)}</ul> : <p>Nobody is waiting for anything. Enjoy it.</p>}
      </section>
      <section aria-labelledby="ledger-believe" className="space-y-1">
        <h4 id="ledger-believe" className="st-paper-title">Who to believe</h4>
        <p className="pt-2">Over the last sixty days, the Ledger was {tally(ledger)}.</p>
        <p>The people at the rail: {tally(rail)}.</p>
      </section>
      <p className="border-t border-[var(--st-line)] pt-4 text-[var(--st-ink-soft)]">{SMALL_NEWS[day % SMALL_NEWS.length]}</p>
    </article>
  );
}
