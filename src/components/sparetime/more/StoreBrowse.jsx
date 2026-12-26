import StoreFeatured from "@/components/sparetime/more/StoreFeatured";
import StoreRow from "@/components/sparetime/more/StoreRow";
import { APP_STORE_SECTIONS, FEATURED_ID } from "@/lib/app-catalog";
import { closedNote } from "@/lib/availability";
import { latestReleases, shortReleaseDate } from "@/lib/app-releases";
import { searchApps } from "@/lib/app-search";
import { CATEGORIES } from "@/lib/machine";

// Two columns only when each has room for its text and button.
const LIST = "grid gap-x-6 grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))]";

/** The App Store's front page: search, categories, the featured app, what's new, then every app by category. */
export default function StoreBrowse({ programs, query, category, onQuery, onCategory, isInstalled, onShow, onInstall, onOpen }) {
  const searching = query.trim() !== "";
  const sections = APP_STORE_SECTIONS.filter((id) => programs.some((program) => program.category === id)); // none is ever shown empty
  const inCategory = category ? programs.filter((program) => program.category === category) : programs;
  const results = searchApps(inCategory, query);
  const featured = programs.find((program) => program.id === FEATURED_ID && !closedNote(program.id));
  const row = (program, extra) => (
    <StoreRow key={program.id} program={program} installed={isInstalled(program.id)} onShow={onShow} onInstall={onInstall} onOpen={onOpen} {...extra} />
  );

  return (
    <>
      <div className="space-y-3">
        <input
          type="search"
          value={query}
          maxLength={60}
          aria-label="Search apps"
          placeholder="Search apps"
          autoComplete="off"
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !query) return;
            event.preventDefault();
            event.stopPropagation();
            onQuery("");
          }}
          className="block min-h-[var(--st-touch)] w-full cursor-text rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base text-[var(--st-ink)] [&::-webkit-search-cancel-button]:grayscale"
        />
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          {[null, ...sections].map((id) => (
            <button key={id ?? "all"} type="button" aria-pressed={category === id} onClick={() => onCategory(id)} className={`st-hand st-button ${category === id ? "st-on" : ""}`}>
              {id ? CATEGORIES[id].label : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* Always present, so each new count is announced. */}
      <p role="status" className={searching ? "text-sm text-[var(--st-ink-soft)]" : "sr-only"}>
        {searching ? `${results.length === 0 ? "No apps match" : results.length === 1 ? "1 app matches" : `${results.length} apps match`} “${query.trim()}”${category ? ` in ${CATEGORIES[category].label}` : ""}.` : ""}
      </p>

      {searching ? (
        results.length > 0 ? (
          <ul className={LIST}>{results.map((program) => row(program))}</ul>
        ) : (
          <button
            type="button"
            onClick={() => {
              onQuery("");
              onCategory(null);
            }}
            className="st-hand st-button"
          >
            Show all apps
          </button>
        )
      ) : (
        <>
          {category ? null : (
            <>
              {featured ? (
                <StoreFeatured program={featured} installed={isInstalled(featured.id)} onShow={onShow} onInstall={onInstall} onOpen={onOpen} />
              ) : null}
              <section aria-labelledby="store-latest">
                <h3 id="store-latest" className="st-title border-b border-[var(--st-line)] pb-2">New and updated</h3>
                <ul className={LIST}>
                  {latestReleases(programs.filter((program) => program !== featured), 4).map(({ program, latest, isNew }) =>
                    row(program, {
                      idPrefix: "latest-",
                      caption: `${isNew ? "New" : "Updated"} ${shortReleaseDate(latest.date)} · ${isNew ? program.blurb : latest.notes[0]}`,
                    }),
                  )}
                </ul>
              </section>
            </>
          )}
          {sections.filter((id) => !category || id === category).map((id) => (
            <section key={id} aria-labelledby={`store-${id}`}>
              <h3 id={`store-${id}`} className="st-title border-b border-[var(--st-line)] pb-2">{CATEGORIES[id].label}</h3>
              <ul className={LIST}>{programs.filter((program) => program.category === id).map((program) => row(program))}</ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}
