import RadioDock from "@/components/sparetime/RadioDock";
import { useMinute } from "@/hooks/useMinute";
import { shortDate, shortTime } from "@/lib/clock-format";

/**
 * The System Bar: Sparetime, the radio control, status, date and time. With a
 * program open on a small screen it carries the Programs control, which uses
 * the existing close action to return to the Program Library.
 */
export default function SystemBar({ status, onPrograms, hideRadio = false }) {
  const now = useMinute();

  return (
    <footer className="st-machine-bar st-glitch-header">
      <div className="flex min-w-0 items-center gap-2">
        <span className="st-title shrink-0 text-[15px]">Sparetime</span>
        {onPrograms ? (
          <button type="button" onClick={onPrograms} className="st-hand st-button st-button-quiet min-[900px]:hidden">
            Programs
          </button>
        ) : null}
      </div>
      <div className="flex min-w-0 items-center gap-3 text-[13px]">
        {hideRadio ? null : <RadioDock />}
        {status ? (
          <span aria-hidden="true" className="hidden whitespace-nowrap text-[var(--st-ink-soft)] lg:inline">
            {status}
          </span>
        ) : null}
        <span className="hidden whitespace-nowrap tabular-nums sm:inline">{now ? shortDate(now) : null}</span>
        <span className="whitespace-nowrap font-bold tabular-nums">{now ? shortTime(now) : null}</span>
      </div>
    </footer>
  );
}