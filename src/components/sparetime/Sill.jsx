import RadioDock from "@/components/sparetime/RadioDock";
import { useMinute } from "@/hooks/useMinute";
import { shortTime } from "@/lib/clock-format";

/**
 * The Sill: the 44px strip along the bottom of the home window and of every
 * program. "Sparetime" (and a Shelf button inside programs) on the left; the
 * radio control, the status text and the time on the right.
 */
export default function Sill({ onShelf, status, hideRadio = false, className = "" }) {
  const now = useMinute();

  return (
    <footer
      className={`box-content flex h-11 shrink-0 items-center justify-between gap-3 bg-[var(--st-paper)] px-3 sm:px-4 ${className}`}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="font-display text-base">Sparetime</span>
        {onShelf ? (
          <button
            type="button"
            onClick={onShelf}
            className="st-hand inline-flex min-h-[2.75rem] items-center border border-transparent px-2 text-[13px] hover:border-[var(--st-ink)] hover:bg-[var(--st-paper-deep)]"
          >
            Shelf
          </button>
        ) : null}
      </div>
      <div className="flex min-w-0 items-center gap-3 text-[13px]">
        {hideRadio ? null : <RadioDock />}
        {status ? (
          <span aria-hidden="true" className="hidden whitespace-nowrap sm:inline">
            {status}
          </span>
        ) : null}
        <span className="whitespace-nowrap tabular-nums">{now ? shortTime(now) : null}</span>
      </div>
    </footer>
  );
}