import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useConnections } from "@/hooks/useBulletin";

/** Who someone follows, or who follows them. */
export default function Connections({ joinedAt, handle, list, me, follows, onPerson, onFollow, onList }) {
  const mine = handle === me.handle;
  const query = useConnections(joinedAt, handle, mine);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Tracing the cords…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  const people = query.data[list];
  const nobody = list === "following" ? (mine ? "You don’t follow anyone yet. People is a good place to start." : "They don’t follow anyone.") : mine ? "Nobody follows you yet." : "Nobody follows them yet.";
  return (
    <section aria-labelledby="connections-title" className="space-y-3">
      <h3 id="connections-title" className="font-display text-[1.375rem] leading-tight">{mine ? "You" : `@${handle}`}</h3>
      <div role="group" aria-label="Which list" className="flex gap-2">
        {["following", "followers"].map((one) => (
          <button key={one} type="button" aria-pressed={list === one} onClick={() => onList(one)} className={`st-hand st-button ${list === one ? "st-on" : ""}`}>{one === "following" ? "Following" : "Followers"} {query.data[one].length}</button>
        ))}
      </div>
      {people.length ? (
        <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {people.map((person) => <PersonRow key={person.handle} person={person} isMe={person.handle === me.handle} following={follows.has(person.handle)} onPerson={onPerson} onFollow={onFollow} />)}
        </ul>
      ) : <p className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">{nobody}</p>}
    </section>
  );
}
