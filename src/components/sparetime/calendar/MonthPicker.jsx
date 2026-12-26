import { useEffect, useRef, useState } from "react";
import { FIRST_YEAR, LAST_YEAR } from "@/lib/calendar-days";
import { MONTHS } from "@/lib/calendar-grid";

/** Straight to any month of any year. */
export default function MonthPicker({ month, counts, onPick, onClose }) {
  const [text, setText] = useState(String(month.year));
  const yearRef = useRef(null);
  useEffect(() => yearRef.current?.focus({ preventScroll: true }), []);
  const year = /^\d{1,4}$/.test(text.trim()) ? Number(text) : NaN;
  const good = year >= FIRST_YEAR && year <= LAST_YEAR;
  const step = (by) => setText(String(Math.min(LAST_YEAR, Math.max(FIRST_YEAR, (good ? year : month.year) + by))));
  const start = String(year).padStart(4, "0");
  const written = new Set(Object.keys(counts).filter((day) => day.startsWith(`${start}-`)).map((day) => Number(day.slice(5, 7)) - 1));
  return (
    <div
      role="group"
      aria-label="Go to a month"
      className="space-y-3"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="flex items-end gap-2">
        <button type="button" aria-label="A year earlier" onClick={() => step(-1)} className="st-hand st-button px-3">←</button>
        <label className="min-w-0 flex-1 text-center text-sm">
          <span className="mb-1 block">Year</span>
          <input ref={yearRef} type="text" inputMode="numeric" maxLength={4} value={text} aria-invalid={!good} onChange={(event) => setText(event.target.value)} className="h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-center text-[16px] tabular-nums" />
        </label>
        <button type="button" aria-label="A year later" onClick={() => step(1)} className="st-hand st-button px-3">→</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {MONTHS.map((name, index) => (
          <button key={name} type="button" disabled={!good} aria-label={`${name}${written.has(index) ? ", something written" : ""}`} aria-current={year === month.year && index === month.month ? "true" : undefined} onClick={() => onPick({ year, month: index })} className={`st-hand st-button relative px-1 ${year === month.year && index === month.month ? "st-on" : ""}`}>
            {name.slice(0, 3)}
            {written.has(index) ? <span aria-hidden="true" className="absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 bg-current" /> : null}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm empty:hidden">{good ? "" : `Type a year from ${FIRST_YEAR} to ${LAST_YEAR}.`}</p>
      <button type="button" onClick={onClose} className="st-hand st-button st-button-quiet">Back to the month</button>
    </div>
  );
}
