import { useEffect, useState } from "react";
import { dayDate, dayKey } from "@/lib/journal-store";

const shortDate = (day) => dayDate(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const EARLIEST = "1900-01-01";
const firstLine = (body) => body.trim().split("\n")[0];

/** Today, a date picker for any earlier day, and every written page, newest first. */
export default function JournalList({ days, entries, selected, onOpen, className }) {
  const today = dayKey(new Date());
  // What the picker shows while a date is being typed; it follows the open page otherwise.
  const [picked, setPicked] = useState(selected);
  useEffect(() => setPicked(selected), [selected]);
  return (
    <section aria-label="Journal entries" className={className}>
      <div className="space-y-3 border-b border-[var(--st-line)] p-3">
        <button type="button" onClick={() => onOpen(today)} className="st-hand st-button w-full">Today</button>
        <label className="block text-sm text-[var(--st-ink-soft)]">
          Go to a date
          <input
            type="date"
            value={picked}
            min={EARLIEST}
            max={today}
            onChange={(event) => {
              const day = event.target.value;
              setPicked(day);
              if (dayDate(day) && day >= EARLIEST && day <= today) onOpen(day, { stay: true });
            }}
            onBlur={() => setPicked(selected)}
            className="mt-1 block min-h-[var(--st-touch)] w-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-2 text-[15px] text-[var(--st-ink)]"
          />
        </label>
      </div>
      {days.length === 0 ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">No entries yet. Write something on today&apos;s page to start.</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {days.map((day) => (
            <li key={day} className="border-b border-[var(--st-line)]">
              <button
                type="button"
                onClick={() => onOpen(day)}
                aria-current={day === selected ? "true" : undefined}
                className={`st-hand block min-h-[var(--st-touch)] w-full px-3 py-2 text-left ${day === selected ? "bg-[var(--st-selected)] text-[var(--st-selected-text)]" : "hover:bg-[var(--st-hover)]"}`}
              >
                <span className="block text-[15px] font-semibold">{shortDate(day)}</span>
                <span className={`block truncate text-sm ${day === selected ? "" : "text-[var(--st-ink-soft)]"}`}>{firstLine(entries[day].body)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
