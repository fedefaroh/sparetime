import { useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import MonthGrid from "@/components/sparetime/calendar/MonthGrid";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { MONTHS, monthFor } from "@/lib/calendar-grid";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/**
 * Calendar: a read-only local month. The shown month is "this many months from
 * the current one", so Today is just zero, reopening starts there, and a change
 * of day while the window is open moves today's highlight on its own.
 */
export default function CalendarProgram() {
  const closeProgram = useCloseProgram();
  const [now, refresh] = useNow(true, 30000);
  const [shift, setShift] = useState(0);

  const today = now === null ? null : new Date(now);
  const month = today ? monthFor(today, shift) : null;

  return (
    <ProgramWindow title="Calendar" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[34rem] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Previous month" onClick={() => setShift(shift - 1)} className={BUTTON}>
            Prev
          </button>
          <h3 aria-live="polite" className="min-h-[1.5rem] text-center text-[16px] font-semibold">
            {month ? `${MONTHS[month.month]} ${month.year}` : ""}
          </h3>
          <button type="button" aria-label="Next month" onClick={() => setShift(shift + 1)} className={BUTTON}>
            Next
          </button>
        </div>
        {month ? <MonthGrid today={today} month={month} /> : <div className="h-72" />}
        <div className="flex justify-center">
          <button
            type="button"
            aria-label="Go to today"
            onClick={() => {
              setShift(0);
              refresh();
            }}
            className={BUTTON}
          >
            Today
          </button>
        </div>
      </div>
    </ProgramWindow>
  );
}