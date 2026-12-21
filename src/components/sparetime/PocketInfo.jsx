import { useMinute } from "@/hooks/useMinute";
import { shortTime, weekdayDate } from "@/lib/clock-format";

/**
 * The secondary display under a Pocket program: the time and date, large.
 * While Clock is open the date leads instead, so the clock is not repeated.
 * Rendered only after mount.
 */
export default function PocketInfo({ programId }) {
  const now = useMinute();
  const dateFirst = programId === "clock";
  return (
    <div aria-hidden="true" className="st-machine-info st-display">
      {now ? (
        <div className="relative flex h-full flex-col justify-end gap-1 p-5">
          <p className={dateFirst ? "st-display-xl text-[clamp(1.75rem,3vw,2.75rem)]" : "st-display-xl tabular-nums text-[clamp(2.25rem,4.4vw,4rem)]"}>
            {dateFirst ? weekdayDate(now) : shortTime(now)}
          </p>
          {dateFirst ? null : <p className="text-[15px] text-[var(--st-display-text)] opacity-80">{weekdayDate(now)}</p>}
        </div>
      ) : null}
    </div>
  );
}