import { CORRECTION } from "@/lib/signal-room-script";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/** The finished station log, with the correction entered. */
export default function CompletedLog({ archiveLabel, onReplay, onArchive, onDesktop }) {
  return (
    <section aria-labelledby="completed-log" className="space-y-3 border border-[var(--st-ink)] bg-[var(--st-paper)] p-3">
      <h3 id="completed-log" className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
        Station log
      </h3>
      <p className="text-sm text-[var(--st-ink-soft)] line-through">Public feed silent. Channel Three active.</p>
      <p className="font-display text-[1rem] leading-snug">{CORRECTION}</p>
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