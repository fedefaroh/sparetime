import { useEffect, useMemo, useRef } from "react";
import Mark from "@/components/sparetime/calendar/Mark";
import { dayKey, longDay, moveDay, readDay } from "@/lib/calendar-days";
import { WEEKDAYS, buildWeeks } from "@/lib/calendar-grid";
import { drawMoon, drawRing, drawStroke } from "@/lib/calendar-room";
import { moonsIn } from "@/lib/moon-days";

const KEYS = {
  ArrowLeft: { days: -1 },
  ArrowRight: { days: 1 },
  ArrowUp: { days: -7 },
  ArrowDown: { days: 7 },
  PageUp: { months: -1 },
  PageDown: { months: 1 },
};
const MOONS = Object.fromEntries(["new", "first", "full", "last"].map((phase) => [phase, [() => drawMoon(phase, 3), () => drawMoon(phase)]]));
const MOON_NAMES = { new: "new moon", first: "first quarter moon", full: "full moon", last: "last quarter moon" };
const ring = () => drawRing(), smallRing = () => drawRing(20, 15), stroke = () => drawStroke();

/**
 * One month, as squares on the page. Every day can be chosen. One day takes the Tab key and the arrows move from there, a
 * day or a week at a time, into the next month too. Page Up and Page Down move a month, with Shift a year. `written` is
 * what's on each day: its words are read in the square when there's room (`words`), and a pencil mark stands for them when there isn't.
 */
export default function MonthGrid({ month, chosen, today, counts, written, words, scale, height, onChoose }) {
  const weeks = buildWeeks(month.year, month.month).filter((week) => week.some((day) => day !== null));
  const moons = useMemo(() => moonsIn(month.year, month.month), [month.year, month.month]);
  const tableRef = useRef(null);
  const followRef = useRef(false); // the last move came from the keyboard here
  const inside = readDay(chosen);
  const shown = inside.year === month.year && inside.month === month.month;
  const stop = shown ? chosen : dayKey(month.year, month.month, 1);
  const thisMonth = today.startsWith(dayKey(month.year, month.month, 1).slice(0, 8));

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
    <table ref={tableRef} role="grid" aria-label="Days" onKeyDown={onKeyDown} className="st-wall-days" data-words={words || undefined} style={{ "--lines": height / weeks.length / scale >= 31 ? 2 : 1 }}>
      <thead>
        <tr>
          {WEEKDAYS.map((day) => <th key={day.full} scope="col" abbr={day.full}>{day.short}</th>)}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, w) => (
          <tr key={w} style={{ height: height / weeks.length }}>
            {week.map((day, d) => {
              if (day === null) return <td key={d} />;
              const key = dayKey(month.year, month.month, day);
              const [on, now, count, moon] = [key === chosen, key === today, counts[key] ?? 0, moons[day]];
              return (
                <td key={d} aria-selected={on}>
                  <button
                    type="button"
                    data-day={key}
                    data-weekday={d}
                    tabIndex={key === stop ? 0 : -1}
                    aria-current={now ? "date" : undefined}
                    aria-label={`${longDay(key)}${now ? ", today" : ""}${moon ? `, ${MOON_NAMES[moon]}` : ""}${count ? `, ${count} ${count === 1 ? "note" : "notes"}` : ""}`}
                    onClick={() => onChoose(key)}
                    className="st-hand st-wall-day"
                    data-on={on || undefined}
                  >
                    <b>
                      {now ? <Mark draw={words ? ring : smallRing} scale={scale} /> : thisMonth && key < today ? <Mark draw={stroke} scale={scale} /> : null}
                      <span>{day}</span>
                    </b>
                    {moon ? <Mark draw={MOONS[moon][words ? 1 : 0]} scale={scale} className="st-wall-moon" /> : null}
                    {count ? words ? <small aria-hidden="true">{written[key]}</small> : <i aria-hidden="true" className="st-wall-pencil" /> : null}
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
