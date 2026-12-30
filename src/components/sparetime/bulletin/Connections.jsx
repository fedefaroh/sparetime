import Hung from "@/components/sparetime/bulletin/Hung";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useConnections } from "@/hooks/useBulletin";

/** Who someone follows, or who follows them. */
export default function Connections({ joinedAt, handle, list, me, follows, onPerson, onFollow, onList }) {
  const mine = handle === me.handle;
  const query = useConnections(joinedAt, handle, mine);
  if (query.isPending) return <Strip role="status">Tracing the cords…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const people = query.data[list];
  const nobody = list === "following" ? (mine ? "You don’t follow anyone yet. People is a good place to start." : "They don’t follow anyone.") : mine ? "Nobody follows you yet." : "Nobody follows them yet.";
  return (
    <section aria-labelledby="connections-title" className="st-folk">
      <div className="st-heading">
        <Strip as="h3" id="connections-title">{mine ? "You" : `@${handle}`}</Strip>
        <div role="group" aria-label="Which list" className="st-bench-keys">
          {["following", "followers"].map((one) => (
            <button key={one} type="button" aria-pressed={list === one} onClick={() => onList(one)} className="st-hand st-button">{one === "following" ? "Following" : "Followers"} {query.data[one].length}</button>
          ))}
        </div>
      </div>
      {people.length ? <Hung least={250}>{people.map((person) => <PersonRow key={person.handle} person={person} isMe={person.handle === me.handle} following={follows.has(person.handle)} onPerson={onPerson} onFollow={onFollow} />)}</Hung> : <Strip>{nobody}</Strip>}
    </section>
  );
}
