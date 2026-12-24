import { byMonth, minutesText } from "@/lib/fieldhouse-store";
import { dayDate } from "@/lib/journal-store";

const monthName = (month) => dayDate(`${month}-01`).toLocaleDateString(undefined, { month: "long", year: "numeric" });
const shortDay = (day) => dayDate(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** Every workout and game by month, newest first. Choosing one opens it. */
export default function EntryList({ entries, onEdit }) {
  if (!entries.length) return <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing here yet. Add your last workout or game to start.</p>;
  return byMonth(entries).map(({ month, entries: list }) => (
    <section key={month} aria-label={monthName(month)}>
      <h3 className="st-title mb-1">{monthName(month)}</h3>
      <ul>
        {list.map((entry) => (
          <li key={entry.id}>
            <button type="button" onClick={() => onEdit(entry)} className="st-hand flex min-h-[var(--st-touch)] w-full items-baseline gap-3 border-b border-[var(--st-line)] px-1 py-2 text-left hover:bg-[var(--st-hover)]">
              <span className="w-[6.5rem] shrink-0 text-sm text-[var(--st-ink-soft)]">{shortDay(entry.day)}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[15px] font-semibold">{entry.activity}</span>
                {entry.note ? <span className="block truncate text-sm text-[var(--st-ink-soft)]">{entry.note.split("\n")[0]}</span> : null}
              </span>
              {entry.minutes ? <span className="shrink-0 text-sm tabular-nums">{minutesText(entry.minutes)}</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));
}
