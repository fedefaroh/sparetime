import { useEffect, useRef } from "react";
import { dayKey, longDay, moveDay, readDay } from "@/lib/calendar-days";
import { WEEKDAYS, buildWeeks } from "@/lib/calendar-grid";

const KEYS = {
  ArrowLeft: { days: -1 },
  ArrowRight: { days: 1 },
  ArrowUp: { days: -7 },
  ArrowDown: { days: 7 },
  PageUp: { months: -1 },
  PageDown: { months: 1 },
};

/**
 * One month. Every day can be chosen. One day takes the Tab key and the arrows move from
 * there, a day or a week at a time, into the next month too. Page Up and Page Down move a
 * month, with Shift a year. A day with something written on it carries a small square.
 */
export default function MonthGrid({ month, chosen, today, counts, onChoose }) {
  const weeks = buildWeeks(month.year, month.month);
  const tableRef = useRef(null);
  const followRef = useRef(false); // the last move came from the keyboard here
  const inside = readDay(chosen);
  const shown = inside.year === month.year && inside.month === month.month;
  const stop = shown ? chosen : dayKey(month.year, month.month, 1);

  useEffect(() => {
    if (!followRef.current) return;
    followRef.current = false;
    tableRef.current?.querySelector('button[tabindex="0"]')?.focus({ preventScroll: true });
  }, [chosen]);

  const onKeyDown = (event) => {
    const day = event.target.dataset?.day;
    if (!day || event.altKey || event.ctrlKey || event.metaKey) return;
    let move = KEYS[event.key];
    const weekday = Number(event.target.dataset.weekday);
    if (event.key === "Home") move = { days: -weekday };
    if (event.key === "End") move = { days: 6 - weekday };
    if (!move) return;
    event.preventDefault();
    if (event.shiftKey && move.months) move = { months: move.months * 12 };
    const next = moveDay(day, move);
    if (next === chosen) return;
    followRef.current = true;
    onChoose(next);
  };

  return (
    <table ref={tableRef} role="grid" aria-label="Days" onKeyDown={onKeyDown} className="w-full table-fixed border-collapse text-center">
      <thead>
        <tr>
          {WEEKDAYS.map((day) => (
            <th key={day.full} scope="col" abbr={day.full} className="py-1.5 text-[13px] font-normal text-[var(--st-ink-soft)]">{day.short}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, w) => (
          <tr key={w}>
            {week.map((day, d) => {
              if (day === null) return <td key={d} className="h-11" />;
              const key = dayKey(month.year, month.month, day);
              const [on, now, count] = [key === chosen, key === today, counts[key] ?? 0];
              return (
                <td key={d} className="h-11 p-0.5" aria-selected={on}>
                  <button
                    type="button"
                    data-day={key}
                    data-weekday={d}
                    tabIndex={key === stop ? 0 : -1}
                    aria-current={now ? "date" : undefined}
                    aria-label={`${longDay(key)}${now ? ", today" : ""}${count ? `, ${count} ${count === 1 ? "note" : "notes"}` : ""}`}
                    onClick={() => onChoose(key)}
                    className={`st-hand relative flex h-full w-full items-center justify-center rounded-[var(--st-radius)] border text-[15px] tabular-nums ${on ? "st-on" : `hover:bg-[var(--st-hover)] ${now ? "border-[var(--st-ink)] font-semibold" : "border-transparent"}`}`}
                  >
                    {day}
                    {count ? <span aria-hidden="true" className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 bg-current" /> : null}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
