import StoreRow from "@/components/sparetime/more/StoreRow";
import { APP_STORE_SECTIONS } from "@/lib/app-catalog";
import { searchApps } from "@/lib/app-search";
import { CATEGORIES } from "@/lib/machine";

const plain = (name) => name.replace(/^The /, "");
const byName = (a, b) => plain(a.name).localeCompare(plain(b.name), "en");

/** The App Store's one list: every app by kind and then by name, or one kind, this person's own, or what a search found. */
export default function StoreBrowse({ programs, query, category, yours, isInstalled, onShowAll, ...actions }) {
  const list = (some) => (
    <ul className="st-store-list">
      {some.map((program) => <StoreRow key={program.id} program={program} installed={isInstalled(program.id)} {...actions} />)}
    </ul>
  );
  if (query.trim()) {
    const results = searchApps(programs, query);
    const count = results.length === 0 ? "No apps match" : results.length === 1 ? "1 app matches" : `${results.length} apps match`;
    return (
      <>
        <p role="status" className="text-[15px] text-[var(--st-ink-soft)]">{count} “{query.trim()}”.</p>
        {results.length ? list(results) : <button type="button" onClick={onShowAll} className="st-hand st-button">Show all apps</button>}
      </>
    );
  }
  if (!programs.length) return <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing here yet. Choose All, and download something you like the look of.</p>;
  if (category || yours) return <section key={category ?? "yours"} aria-label={category ? CATEGORIES[category].label : "Yours"} className="st-store-in">{list([...programs].sort(byName))}</section>;
  return (
    <div className="st-store-in space-y-8">
      {APP_STORE_SECTIONS.map((id) => {
        const here = programs.filter((program) => program.category === id).sort(byName);
        return here.length === 0 ? null : ( // none is ever shown empty
          <section key={id} aria-labelledby={`store-${id}`}>
            <h3 id={`store-${id}`} className="mb-1 font-display text-[1.375rem] leading-tight">{CATEGORIES[id].label}</h3>
            {list(here)}
          </section>
        );
      })}
    </div>
  );
}
