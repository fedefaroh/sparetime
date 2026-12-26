import StorePick from "@/components/sparetime/more/StorePick";
import StoreRow from "@/components/sparetime/more/StoreRow";
import StoreTile from "@/components/sparetime/more/StoreTile";
import { useMinute } from "@/hooks/useMinute";
import { SHELVES, pickFor } from "@/lib/app-catalog";
import { latestReleases, shortReleaseDate } from "@/lib/app-releases";
import { searchApps } from "@/lib/app-search";
import { closedNote } from "@/lib/availability";
import { CATEGORIES } from "@/lib/machine";

// Until the day is known: written as a calendar day, so the server and every time zone agree on it.
const ANY_DAY = new Date(2026, 0, 1);

/** The App Store's wall: today's pick and the shelves, one category, or what a search found. */
export default function StoreBrowse({ programs, query, category, onShowAll, onShow, onStart }) {
  const today = useMinute();
  const searching = query.trim() !== "";
  const inCategory = category ? programs.filter((program) => program.category === category) : programs;
  const wall = (list) => (
    <ul className="st-store-wall">
      {list.map((program) => <StoreTile key={program.id} program={program} onShow={onShow} onStart={onStart} />)}
    </ul>
  );

  if (searching) {
    const results = searchApps(inCategory, query);
    const count = results.length === 0 ? "No apps match" : results.length === 1 ? "1 app matches" : `${results.length} apps match`;
    return (
      <>
        <p role="status" className="text-sm text-[var(--st-ink-soft)]">{count} “{query.trim()}”{category ? ` in ${CATEGORIES[category].label}` : ""}.</p>
        {results.length > 0 ? wall(results) : <button type="button" onClick={onShowAll} className="st-hand st-button">Show all apps</button>}
      </>
    );
  }

  if (category) {
    return (
      <section aria-labelledby="store-category">
        <h3 id="store-category" className="st-title mb-3">{CATEGORIES[category].label}</h3>
        {wall(inCategory)}
      </section>
    );
  }

  const open = programs.filter((program) => !closedNote(program.id));
  const pick = pickFor(today ?? ANY_DAY, open);
  return (
    <>
      {pick ? <StorePick program={pick} known={today !== null} onShow={onShow} onStart={onStart} /> : null}
      {SHELVES.map(({ id, name, line, apps }) => {
        const here = apps.map((app) => programs.find((program) => program.id === app)).filter(Boolean);
        return here.length === 0 ? null : ( // none is ever shown empty
          <section key={id} aria-labelledby={`shelf-${id}`}>
            <h3 id={`shelf-${id}`} className="font-display text-[1.25rem] leading-tight">{name}</h3>
            <p className="mb-3 mt-1 text-[15px] text-[var(--st-ink-soft)]">{line}</p>
            {wall(here)}
          </section>
        );
      })}
      <section aria-labelledby="store-latest">
        <h3 id="store-latest" className="font-display text-[1.25rem] leading-tight">New and updated</h3>
        <ul className="mt-2">
          {latestReleases(programs, 4).map(({ program, latest, isNew }) => (
            <StoreRow
              key={program.id}
              program={program}
              idPrefix="latest-"
              caption={`${isNew ? "New" : "Updated"} ${shortReleaseDate(latest.date)} · ${isNew ? program.blurb : latest.notes[0]}`}
              onShow={onShow}
              onStart={onStart}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
