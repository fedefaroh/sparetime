import { pageName } from "@/lib/journals";

/** Pages that hold what was typed, and which journal each is in. */
export default function FoundPages({ pages, nameOf, onOpen }) {
  return (
    <section aria-label="Found" className="st-notes-sheet">
      <p role="status" className={pages.length ? "sr-only" : undefined}>{pages.length ? `${pages.length} found` : "Nothing with those words in it."}</p>
      {pages.length ? (
        <ul className="st-notes-pages !mt-0">
          {pages.map((page) => (
            <li key={page.id}>
              <button type="button" onClick={() => onOpen(page)} className="st-hand">
                <span>{pageName(page)}</span>
                <small>{nameOf(page)}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
