import PersonRow from "@/components/sparetime/bulletin/PersonRow";
import Slips from "@/components/sparetime/bulletin/Slips";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useFind } from "@/hooks/useBulletin";
import { wordsOf } from "@/lib/bulletin";

/**
 * What a search found, in two sections: the people who go by it, and the pins that say it.
 * `section` and `oldest` are what the reader chose; with no choice yet, people come first if there are any.
 */
export default function Found({ joinedAt, words, section, oldest, now, me, follows, onFollow, onSection, onOldest, ...actions }) {
  const query = useFind(joinedAt, words);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Looking…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  const { people, pins } = query.data;
  const open = section ?? (people.length || !pins.length ? "people" : "pins");
  const tab = (id, label, count) => (
    <button type="button" aria-pressed={open === id} onClick={() => onSection(id)} className={`st-hand st-button ${open === id ? "st-on" : ""}`}>{label} <span className="tabular-nums">{count}</span></button>
  );
  const nothing = (line) => <p className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">{line}</p>;
  return (
    <section aria-labelledby="found-title" className="space-y-4">
      <h3 id="found-title" className="break-words font-display text-[1.375rem] leading-tight">“{words}”</h3>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Sections" className="flex gap-2">{tab("people", "People", people.length)}{tab("pins", "Pins", pins.length)}</div>
        {open === "pins" && pins.length > 1 ? (
          <label className="flex items-center gap-2 text-sm text-[var(--st-ink-soft)]">
            Order
            <select value={oldest ? "oldest" : "newest"} onChange={(event) => onOldest(event.target.value === "oldest")} className="st-hand min-h-[2.25rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-2 text-[15px] text-[var(--st-ink)]">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        ) : null}
      </div>
      {open === "people" ? (
        people.length ? (
          <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
            {people.map((person) => <PersonRow key={person.handle} person={person} words={wordsOf(words)} isMe={person.handle === me.handle} following={follows.has(person.handle)} onPerson={actions.onPerson} onFollow={onFollow} />)}
          </ul>
        ) : nothing("Nobody here goes by that.")
      ) : pins.length ? <div className="space-y-5"><Slips posts={oldest ? pins.toReversed() : pins} words={wordsOf(words)} now={now} {...actions} /></div> : nothing("No pin on the board says that.")}
    </section>
  );
}
