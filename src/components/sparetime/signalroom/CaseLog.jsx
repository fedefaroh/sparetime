/** A log entry as it was first written, struck out, with its correction. */
export function CorrectedEntry({ page }) {
  return (
    <div className="space-y-1">
      <p className="text-sm text-[var(--st-ink-soft)]"><s>{page.original}</s></p>
      <p className="font-display text-[1.125rem] leading-snug">
        {page.correction}
        {page.blank ? (
          <>
            <span aria-hidden="true" className="ml-2 inline-block w-32 border-b border-[var(--st-ink)]" />
            <span className="sr-only"> left blank</span>
          </>
        ) : null}
      </p>
    </div>
  );
}

/** The pages of the case. A page opens once the one before it is corrected. */
export default function CaseLog({ pages, total, current, onOpen }) {
  return (
    <nav aria-label="Pages of the log" className="flex flex-wrap gap-2">
      {Array.from({ length: total }, (_, index) => {
        const page = pages[index];
        return (
          <button
            key={index}
            type="button"
            disabled={!page}
            aria-current={index === current ? "page" : undefined}
            onClick={() => onOpen(index)}
            className={`st-hand st-button ${index === current ? "st-on" : ""}`}
          >
            Page {index + 1}
            {page?.solved ? <span className="text-sm font-normal">Corrected</span> : null}
          </button>
        );
      })}
    </nav>
  );
}
