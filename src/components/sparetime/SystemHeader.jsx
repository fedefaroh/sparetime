import { useMinute } from "@/hooks/useMinute";
import { shortTime, weekdayDate } from "@/lib/clock-format";

/**
 * The System Header over an open program: Sparetime, the date and the time.
 * "Sparetime" returns home through the existing close action, and on small
 * screens `drawer` (the Programs button) sits before it. Home has its own (HomeRoom).
 */
export default function SystemHeader({ onHome, drawer }) {
  const now = useMinute();

  return (
    <header className="st-machine-head">
      <div className="flex min-w-0 items-center gap-1">
        {drawer}
        {/* The page's first heading. The open program's title comes under it. */}
        <h1 className="flex">
          <button type="button" onClick={onHome} aria-label="Sparetime, return home" className={`st-hand st-button st-button-chrome px-2 text-[15px] ${drawer ? "min-[900px]:-ml-2" : ""}`}>
            Sparetime
          </button>
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-3 text-[14px] tabular-nums">
        <span className="hidden whitespace-nowrap text-[var(--st-ink-soft)] sm:inline">{now ? weekdayDate(now) : null}</span>
        <span className="whitespace-nowrap font-semibold">{now ? shortTime(now) : null}</span>
      </div>
    </header>
  );
}