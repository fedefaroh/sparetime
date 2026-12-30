import Exchange from "@/components/sparetime/bulletin/Exchange";
import Hung from "@/components/sparetime/bulletin/Hung";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { usePeople } from "@/hooks/useBulletin";

/** Everyone there is: the residents on their exchange, then whoever else has an account. */
export default function People({ joinedAt, alone, follows, onPerson, onFollow }) {
  const query = usePeople(joinedAt);
  if (query.isPending) return <Strip role="status">Trying the lines…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const { residents, others } = query.data;
  const here = residents.filter(({ on }) => on);
  const row = (person, line) => <PersonRow key={person.handle} person={person} line={line} following={follows.has(person.handle)} onPerson={onPerson} onFollow={onFollow} />;
  return (
    <div className="st-folk">
      <div className="st-switchboard"><Exchange residents={residents} follows={follows} /></div>
      <Strip>{here.length ? `${here.length} on the line at this hour: ${here.map(({ name }) => name).join(", ")}.` : "Nobody is on the line at this hour."}</Strip>
      <section aria-labelledby="residents-title">
        <Hung least={250}>
          <Leaf key="residents" of="residents" hold="clip" className="st-calling">
            <h3 id="residents-title">Residents</h3>
            <p>Eight characters from around Alder Street, written for Sparetime. They keep their own hours and have their own story, a little each day. You can answer them, but they aren’t real people and won’t reply to you.</p>
          </Leaf>
          {residents.map((person, index) => row(person, index + 1))}
        </Hung>
      </section>
      {alone ? null : (
        <section aria-labelledby="others-title">
          <Strip as="h3" id="others-title">{others.length ? "People" : "Nobody else has joined yet"}</Strip>
          {others.length ? <Hung least={250}>{others.map((person) => row(person))}</Hung> : null}
        </section>
      )}
    </div>
  );
}
