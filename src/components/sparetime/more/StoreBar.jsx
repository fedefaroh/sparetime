import { CATEGORIES } from "@/lib/machine";

/** The App Store's one row of controls: search, the categories, and the person's own apps. */
export default function StoreBar({ query, sections, category, yours, count, onQuery, onCategory, onYours }) {
  const chip = (key, label, on, press) => (
    <button key={key} type="button" aria-pressed={on} onClick={press} className={`st-hand st-button ${on ? "st-on" : ""}`}>
      {label}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2">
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
        className="block min-h-[var(--st-touch)] min-w-0 flex-1 basis-[14rem] cursor-text rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base text-[var(--st-ink)] [&::-webkit-search-cancel-button]:grayscale"
      />
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {chip("all", "All", !yours && !category, () => onCategory(null))}
        {sections.map((id) => chip(id, CATEGORIES[id].label, !yours && category === id, () => onCategory(id)))}
        {chip("yours", `Yours (${count})`, yours, onYours)}
      </div>
    </div>
  );
}
