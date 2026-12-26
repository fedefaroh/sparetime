import Change from "@/components/sparetime/exchange/Change";
import { changeIn, companyById, isBlank } from "@/lib/exchange-simulation";

const EXPECTS = {
  ledger: ["The Ledger expects it to go well.", "The Ledger has its doubts."],
  rail: ["At the rail, they say it’s as good as done.", "At the rail, they’re shaking their heads."],
};
const inDays = (days) => (days === 1 ? "Known tomorrow" : `Known in ${days} days`);

/** A company's name, as a way to its page. */
function Name({ id, onCompany }) {
  const { name } = companyById(id);
  return <button type="button" onClick={() => onCompany(id)} className="st-hand st-tap underline underline-offset-4">{name}</button>;
}

/** Something not yet known: the question, who thinks what, and when it will be settled. */
export function Lead({ lead, day, onCompany }) {
  return (
    <li className="space-y-1">
      <p className="text-sm text-[var(--st-ink-soft)]">{onCompany ? <><Name id={lead.companyId} onCompany={onCompany} /> · </> : null}{inDays(lead.due - day)}</p>
      <p>{lead.story.lead}</p>
      <p className="font-semibold">{EXPECTS[lead.source][lead.hopeful ? 0 : 1]}</p>
    </li>
  );
}

/** How a story came out, and what it did to the price. */
export function Settled({ item, market, onCompany }) {
  const { companyId, good, story } = item;
  return (
    <li className="space-y-1">
      <p className="text-[17px] font-semibold leading-snug">{good ? story.good : story.bad}</p>
      <p className="text-sm text-[var(--st-ink-soft)]">{onCompany ? <Name id={companyId} onCompany={onCompany} /> : null} {isBlank(market, companyId) ? null : <Change percent={changeIn(market, companyId).percent} />}</p>
    </li>
  );
}
