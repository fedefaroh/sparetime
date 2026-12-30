import { useEffect, useRef, useState } from "react";
import { FIRST_YEAR, LAST_YEAR } from "@/lib/calendar-days";
import { MONTHS } from "@/lib/calendar-grid";

/** The whole year on one page: straight to any month of any year. */
export default function MonthPicker({ month, counts, style, onPick, onClose }) {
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
      className="st-wall-year"
      style={style}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="st-wall-title">
        <button type="button" aria-label="A year earlier" onClick={() => step(-1)} className="st-hand st-wall-turn"><i aria-hidden="true" /></button>
        <input ref={yearRef} type="text" inputMode="numeric" maxLength={4} value={text} aria-label="Year" aria-invalid={!good} onChange={(event) => setText(event.target.value)} />
        <button type="button" aria-label="A year later" onClick={() => step(1)} className="st-hand st-wall-turn" data-on><i aria-hidden="true" /></button>
        <button type="button" onClick={onClose} className="st-hand st-wall-word">Back<span className="sr-only"> to the month</span></button>
      </div>
      <div className="st-wall-months">
        {MONTHS.map((name, index) => (
          <button key={name} type="button" disabled={!good} aria-label={`${name}${written.has(index) ? ", something written" : ""}`} aria-current={year === month.year && index === month.month ? "true" : undefined} onClick={() => onPick({ year, month: index })} className="st-hand">
            {name.slice(0, 3)}
            {written.has(index) ? <i aria-hidden="true" className="st-wall-pencil" /> : null}
          </button>
        ))}
        <p role="status">{good ? "" : `Type a year from ${FIRST_YEAR} to ${LAST_YEAR}.`}</p>
      </div>
    </div>
  );
}
