const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** Shown once the private transmission has been reached. */
export default function StationLog({ onReplay, onArchive }) {
  return (
    <section aria-labelledby="station-log" className="space-y-3 border border-[var(--st-border-strong)] bg-[var(--st-paper)] p-3">
      <h3 id="station-log" className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
        Station log
      </h3>
      <p className="font-display text-[1rem] leading-snug">Public feed silent. Channel Three active.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReplay} className={BUTTON}>
          Replay
        </button>
        <button type="button" onClick={onArchive} className={BUTTON}>
          Back to the archive
        </button>
      </div>
    </section>
  );
}