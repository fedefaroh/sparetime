import { CATEGORIES } from "@/lib/machine";

/** The App Store's one line of controls: the kinds of app, the person's own, and search. */
export default function StoreBar({ query, sections, category, yours, onQuery, onCategory, onYours }) {
  const tab = (key, label, on, press) => (
    <button key={key} type="button" aria-pressed={on} onClick={press} className="st-hand st-store-tab">{label}</button>
  );
  return (
    <div className="st-store-bar">
      <div role="group" aria-label="Show" className="st-store-tabs">
        {tab("all", "All", !yours && !category, () => onCategory(null))}
        {sections.map((id) => tab(id, CATEGORIES[id].label, !yours && category === id, () => onCategory(id)))}
        {tab("yours", "Yours", yours, onYours)}
      </div>
      <input
        type="search"
        value={query}
        maxLength={60}
        aria-label="Search apps"
        placeholder="Search"
        autoComplete="off"
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !query) return;
          event.preventDefault();
          event.stopPropagation();
          onQuery("");
        }}
        className="st-store-search cursor-text [&::-webkit-search-cancel-button]:grayscale"
      />
    </div>
  );
}
