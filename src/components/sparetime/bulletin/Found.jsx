import Hung from "@/components/sparetime/bulletin/Hung";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useFind } from "@/hooks/useBulletin";
import { wordsOf } from "@/lib/bulletin";

/**
 * What a search found, in two sections: the people who go by it, and the pins that say it.
 * `section` and `oldest` are what the reader chose; with no choice yet, people come first if there are any.
 */
export default function Found({ joinedAt, words, section, oldest, now, me, follows, onFollow, onSection, onOldest, ...actions }) {
  const query = useFind(joinedAt, words);
  if (query.isPending) return <Strip role="status">Looking…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const { people, pins } = query.data;
  const open = section ?? (people.length || !pins.length ? "people" : "pins");
  const tab = (id, label, count) => (
    <button type="button" aria-pressed={open === id} onClick={() => onSection(id)} className="st-hand st-button">{label} <span className="tabular-nums">{count}</span></button>
  );
  const nothing = (line) => <Strip>{line}</Strip>;
  const shown = oldest ? pins.toReversed() : pins;
  return (
    <section aria-labelledby="found-title" className="st-folk">
      <div className="st-heading">
        <Strip as="h3" id="found-title">“{words}”</Strip>
        <div role="group" aria-label="Sections" className="st-bench-keys">{tab("people", "People", people.length)}{tab("pins", "Pins", pins.length)}</div>
        {open === "pins" && pins.length > 1 ? <div role="group" aria-label="Order" className="st-bench-keys">{[[false, "Newest"], [true, "Oldest"]].map(([is, label]) => <button key={label} type="button" aria-pressed={Boolean(oldest) === is} onClick={() => onOldest(is)} className="st-hand st-button">{label}</button>)}</div> : null}
      </div>
      {open === "people"
        ? people.length ? <Hung least={250}>{people.map((person) => <PersonRow key={person.handle} person={person} words={wordsOf(words)} isMe={person.handle === me.handle} following={follows.has(person.handle)} onPerson={actions.onPerson} onFollow={onFollow} />)}</Hung> : nothing("Nobody here goes by that.")
        : shown.length ? <Hung least={270}>{shown.map((post) => <Post key={post.id} post={post} dated words={wordsOf(words)} now={now} {...actions} />)}</Hung> : nothing("No pin on the board says that.")}
    </section>
  );
}
