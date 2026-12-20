import { WEEKDAYS, buildWeeks, isToday } from "@/lib/calendar-grid";

// Read-only: cells are plain table cells, not controls, so they take no focus.
export default function MonthGrid({ today, month }) {
  const weeks = buildWeeks(month.year, month.month);
  return (
    <table className="w-full table-fixed border-collapse text-center">
      <thead>
        <tr>
          {WEEKDAYS.map((day) => (
            <th
              key={day.full}
              scope="col"
              abbr={day.full}
              className="border border-[var(--st-line)] py-1.5 text-[10px] font-normal uppercase tracking-wide text-[var(--st-ink-soft)] sm:text-[11px]"
            >
              {day.short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, w) => (
          <tr key={w}>
            {week.map((day, d) => {
              const current = day !== null && isToday(today, month, day);
              return (
                <td
                  key={d}
                  aria-current={current ? "date" : undefined}
                  className={`h-10 border border-[var(--st-line)] text-sm tabular-nums sm:h-12 ${
                    current
                      ? "bg-[var(--st-paper-deep)] font-bold outline outline-2 -outline-offset-2 outline-[var(--st-ink)]"
                      : ""
                  }`}
                >
                  {day}
                  {current ? <span className="sr-only"> (today)</span> : null}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}