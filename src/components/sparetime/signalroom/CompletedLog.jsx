const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** The finished station log, with the correction entered. */
export default function CompletedLog({ correction, archiveLabel, onReplay, onArchive, onDesktop }) {
  return (
    <section aria-labelledby="completed-log" className="space-y-3 border border-[var(--st-border-strong)] bg-[var(--st-paper)] p-3">
      <h3 id="completed-log" className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
        Station log
      </h3>
      <p className="text-sm text-[var(--st-ink-soft)] line-through">Public feed silent. Channel Three active.</p>
      <p className="font-display text-[1rem] leading-snug">{correction}</p>
      <p className="text-xs text-[var(--st-ink-soft)]">Correction recorded.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReplay} className={BTN}>
          Replay investigation
        </button>
        <button type="button" onClick={onArchive} className={BTN}>
          {archiveLabel}
        </button>
        <button type="button" onClick={onDesktop} className={BTN}>
          Return to the desktop
        </button>
      </div>
    </section>
  );
}