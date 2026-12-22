import { useState } from "react";
import { PAGES, SEARCH_IDS } from "@/lib/internet-pages";

/**
 * The Internet start page: a search field that opens a list of five phrases.
 * Tap, click, or Arrow keys + Enter choose one. Escape closes the list first.
 */
export default function SearchHome({ query, onQuery, startOpen, onOpen, onAbout }) {
  const [open, setOpen] = useState(startOpen);
  const [active, setActive] = useState(-1);

  const needle = query.trim().toLowerCase();
  const matches = SEARCH_IDS.filter((id) => PAGES[id].title.toLowerCase().includes(needle));

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(matches.length - 1, i + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (event.key === "Enter") {
      const pick = matches[active] ?? (needle && matches.length === 1 ? matches[0] : null);
      if (pick) {
        event.preventDefault();
        onOpen(pick);
      }
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation(); // close the list, not the window
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[40rem] space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">Sparetime Internet</p>
        <h3 className="mt-2 font-display text-[18px]">Search the archive</h3>
      </div>

      <div>
        <label htmlFor="internet-search" className="sr-only">
          Search the archive
        </label>
        <input
          id="internet-search"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="internet-results"
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `phrase-${matches[active]}` : undefined}
          autoComplete="off"
          placeholder="Search the archive"
          value={query}
          onChange={(event) => {
            onQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-h-[2.75rem] w-full cursor-text border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base text-[var(--st-ink)]"
        />
        {open ? (
          <ul id="internet-results" role="listbox" aria-label="Suggested phrases" className="border border-t-0 border-[var(--st-border-strong)] bg-[var(--st-surface)]">
            {matches.length === 0 ? (
              <li className="px-3 py-3 text-sm text-[var(--st-ink-soft)]">Nothing in this archive matches.</li>
            ) : (
              matches.map((id, index) => (
                <li
                  key={id}
                  id={`phrase-${id}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onOpen(id)}
                  className={`st-hand flex min-h-[2.75rem] items-center border-b border-[var(--st-line)] px-3 text-sm last:border-b-0 hover:bg-[var(--st-paper-deep)] ${
                    index === active ? "bg-[var(--st-paper-deep)] font-bold" : ""
                  }`}
                >
                  {PAGES[id].title}
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onAbout}
        className="st-hand inline-flex min-h-[2.75rem] items-center text-sm underline underline-offset-4"
      >
        About this archive
      </button>
    </div>
  );
}