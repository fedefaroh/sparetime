import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import CalendarRecovery from "@/components/sparetime/calendar/CalendarRecovery";
import DayNotes from "@/components/sparetime/calendar/DayNotes";
import FindNotes from "@/components/sparetime/calendar/FindNotes";
import MonthGrid from "@/components/sparetime/calendar/MonthGrid";
import MonthPicker from "@/components/sparetime/calendar/MonthPicker";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { keyOf, moveDay, readDay } from "@/lib/calendar-days";
import { MONTHS } from "@/lib/calendar-grid";
import { countDays, loadCalendar, useCalendarStore } from "@/lib/calendar-store";

/**
 * Calendar: a month, and the chosen day with what is written on it, side by side or one
 * above the other. Any day, past or future, can be written on. The day is kept in the
 * address (?day=), so a refresh stays on it; opened fresh, it is today, and stays today
 * past midnight, unless something is being written: that day stays open until it is left.
 */
export default function CalendarProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const store = useCalendarStore();
  const [now] = useNow(true, 30000);
  const [view, setView] = useState("month"); // month | picker | find
  const [held, setHeld] = useState(null); // the day being written on
  const titleRef = useRef(null);
  const findRef = useRef(null);
  const backRef = useRef(null); // which button takes the focus back
  const openRef = useRef(null); // the day a found or earlier note is on, on its way to being shown
  const counts = useMemo(() => countDays(store.notes), [store.notes]);
  useEffect(loadCalendar, []);
  useEffect(() => {
    if (view !== "month") return;
    backRef.current?.current?.focus({ preventScroll: true });
    backRef.current = null;
  }, [view]);
  useEffect(() => {
    const title = document.getElementById("calendar-day");
    if (!openRef.current || title?.dataset.day !== openRef.current) return;
    openRef.current = null;
    title.focus();
  }, [view, search.day]);

  if (now === null || store.phase === "idle") return <ProgramWindow title="Calendar" onClose={closeProgram}><div className="st-calendar" /></ProgramWindow>;
  if (store.phase === "unreadable") return <ProgramWindow title="Calendar" onClose={closeProgram}><CalendarRecovery raw={store.raw} /></ProgramWindow>;

  const today = keyOf(new Date(now));
  const chosen = readDay(search.day) ? search.day : held ?? today;
  const month = readDay(chosen);
  const choose = (day) => {
    setHeld(null);
    navigate({ to: "/program/$programId", params: { programId: "calendar" }, search: day === today ? {} : { day }, replace: true, state: true });
  };
  const open = (day) => {
    openRef.current = day;
    choose(day);
    setView("month");
  };
  const back = (to) => {
    backRef.current = to;
    setView("month");
  };
  const pick = ({ year, month: index }) => {
    choose(moveDay(chosen, { months: (year - month.year) * 12 + index - month.month }));
    back(titleRef);
  };

  return (
    <ProgramWindow title="Calendar" onClose={closeProgram}>
      <div className="st-calendar">
        {view === "find" ? (
          <FindNotes notes={store.notes} today={today} onDay={open} onClose={() => back(findRef)} />
        ) : (
          <div className="grid gap-6 window-wide:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
            <div className="min-w-0 space-y-3">
              {view === "picker" ? <MonthPicker month={month} counts={counts} onPick={pick} onClose={() => back(titleRef)} /> : (
                <>
                  <div className="flex items-center justify-between gap-1">
                    <button type="button" aria-label="Previous month" onClick={() => choose(moveDay(chosen, { months: -1 }))} className="st-hand st-button px-3">←</button>
                    <h3 className="min-w-0">
                      <button ref={titleRef} type="button" aria-label={`${MONTHS[month.month]} ${month.year}. Go to another month`} onClick={() => setView("picker")} className="st-hand st-button st-button-quiet px-2 text-[16px] underline decoration-[var(--st-line)] underline-offset-4">{MONTHS[month.month]} {month.year}</button>
                    </h3>
                    <button type="button" aria-label="Next month" onClick={() => choose(moveDay(chosen, { months: 1 }))} className="st-hand st-button px-3">→</button>
                  </div>
                  <p aria-live="polite" className="sr-only">{MONTHS[month.month]} {month.year}</p>
                  <MonthGrid month={month} chosen={chosen} today={today} counts={counts} onChoose={choose} />
                  <div className="flex gap-2">
                    <button type="button" disabled={chosen === today} onClick={() => choose(today)} className="st-hand st-button">Today</button>
                    <button ref={findRef} type="button" onClick={() => setView("find")} className="st-hand st-button">Find a note</button>
                  </div>
                </>
              )}
            </div>
            <DayNotes key={chosen} day={chosen} today={today} notes={store.notes} saved={store.saved} onDay={open} onWrite={() => setHeld(chosen)} />
          </div>
        )}
      </div>
    </ProgramWindow>
  );
}
