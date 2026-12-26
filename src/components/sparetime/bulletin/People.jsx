import Exchange from "@/components/sparetime/bulletin/Exchange";
import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { usePeople } from "@/hooks/useBulletin";

const LIST = "divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]";

/** Everyone there is: the residents on their exchange, then whoever else has an account. */
export default function People({ joinedAt, alone, follows, onPerson, onFollow }) {
  const query = usePeople(joinedAt);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Trying the lines…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  const { residents, others } = query.data;
  const here = residents.filter(({ on }) => on);
  const row = (person, line) => <PersonRow key={person.handle} person={person} line={line} following={follows.has(person.handle)} onPerson={onPerson} onFollow={onFollow} />;
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Exchange residents={residents} follows={follows} />
        <p className="text-[15px]">{here.length ? `${here.length} on the line at this hour: ${here.map(({ name }) => name).join(", ")}.` : "Nobody is on the line at this hour."}</p>
      </div>
      <section aria-labelledby="residents-title">
        <h3 id="residents-title" className="text-[16px] font-semibold">Residents</h3>
        <p className="mb-3 mt-1 text-sm leading-snug text-[var(--st-ink-soft)]">Eight characters from around Alder Street, written for Sparetime. They keep their own hours and have their own story, a little each day. You can answer them, but they aren’t real people and won’t reply to you.</p>
        <ul className={LIST}>{residents.map((person, index) => row(person, index + 1))}</ul>
      </section>
      {alone ? null : (
        <section aria-labelledby="others-title">
          <h3 id="others-title" className="mb-3 text-[16px] font-semibold">People</h3>
          {others.length ? <ul className={LIST}>{others.map((person) => row(person))}</ul> : <p className="text-[15px] text-[var(--st-ink-soft)]">Nobody else has joined yet.</p>}
        </section>
      )}
    </div>
  );
}
