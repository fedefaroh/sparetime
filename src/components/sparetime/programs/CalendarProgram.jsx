import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import Drawn from "@/components/sparetime/bulletin/Drawn";
import CalendarRecovery from "@/components/sparetime/calendar/CalendarRecovery";
import DayNotes from "@/components/sparetime/calendar/DayNotes";
import FindNotes from "@/components/sparetime/calendar/FindNotes";
import MonthGrid from "@/components/sparetime/calendar/MonthGrid";
import MonthPicker from "@/components/sparetime/calendar/MonthPicker";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { keyOf, moveDay, readDay } from "@/lib/calendar-days";
import { MONTHS } from "@/lib/calendar-grid";
import { drawCalendarRoom, drawPage, drawRule, planCalendar } from "@/lib/calendar-room";
import { countDays, firstWords, loadCalendar, useCalendarStore } from "@/lib/calendar-store";
import { pieceUrl } from "@/lib/piece";

/** A sheet of its own over the wall, for a phone. */
function Page({ part }) {
  const draw = useCallback((w, h) => drawPage(w, h, part), [part]);
  return <Drawn draw={draw} />;
}

/**
 * Calendar: the one on the kitchen wall, with a picture for the month, and the chosen day on a leaf of its own with what's
 * written on it. Any day, past or future, can be written on. The day is kept in the address (?day=), so a refresh stays on
 * it; opened fresh, it is today, and stays today past midnight, unless something is being written: that day stays open until it is left.
 */
export default function CalendarProgram() {
  const closeProgram = useCloseProgram();
  const openFrom = useOpenFrom("calendar");
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const store = useCalendarStore();
  const [now] = useNow(true, 30000);
  const [view, setView] = useState("month"); // month | picker | find
  const [held, setHeld] = useState(null); // the day being written on
  const [ruling, setRuling] = useState("none");
  const titleRef = useRef(null);
  const findRef = useRef(null);
  const backRef = useRef(null); // which button takes the focus back
  const openRef = useRef(null); // the day a found or earlier note is on, on its way to being shown
  const counts = useMemo(() => countDays(store.notes), [store.notes]);
  const written = useMemo(() => firstWords(store.notes), [store.notes]);
  useEffect(loadCalendar, []);
  useEffect(() => setRuling(pieceUrl(drawRule())), []);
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

  const today = now === null ? null : keyOf(new Date(now));
  const chosen = readDay(search.day) ? search.day : held ?? today;
  const month = chosen ? readDay(chosen) : null;
  const picture = month?.month ?? 0;
  const draw = useCallback((plan, part) => drawCalendarRoom(plan, part, picture), [picture]);

  // A keyboard coming up on a phone leaves less room, so the leaf being written on is brought back into sight.
  const follow = useCallback(() => {
    requestAnimationFrame(() => { if (document.activeElement?.matches(".st-leaf-lines")) document.activeElement.closest(".st-leaf-day").scrollIntoView({ block: "end" }); });
  }, []);

  const choose = (day) => {
    setHeld(null);
    setView("month");
    navigate({ to: "/program/$programId", params: { programId: "calendar" }, search: day === today ? {} : { day }, replace: true, state: true });
  };
  const open = (day) => {
    openRef.current = day;
    choose(day);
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
    <Room programId="calendar" title="Calendar" planOf={planCalendar} draw={draw} foot={false} shrinks onStep={follow} onClose={closeProgram}>
      {({ plan, place, part }) => {
        if (!month || store.phase === "idle") return null;
        const { scale } = plan, sheet = plan.find ?? plan.day, over = plan.find ? <Page part={part} /> : null, name = MONTHS[month.month];
        const finding = view === "find";
        return (
          <div className="st-kitchen" data-shape={plan.shape} data-tight={plan.tight || undefined} style={{ "--ruling": ruling, "--days": `${plan.days.h * scale}px`, "--title": `${plan.title.h * scale}px` }}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /><ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={null} /></div> : null}
            {store.phase === "unreadable" ? <CalendarRecovery raw={store.raw} style={place(sheet)}>{over}</CalendarRecovery> : (
              <>
                {plan.look ? <div className="st-kitchen-find" style={place(plan.look)}><button ref={findRef} type="button" aria-label="Find a note" aria-pressed={finding} onClick={() => setView("find")} className="st-hand st-button">{plan.wide ? "Find a note" : "Find"}</button></div> : null}
                {finding && plan.find ? null : view === "picker" ? <MonthPicker month={month} counts={counts} style={place(plan.page)} onPick={pick} onClose={() => back(titleRef)} /> : (
                  <>
                    <div className="st-wall-title" style={place(plan.title)}>
                      <button type="button" aria-label="Previous month" onClick={() => choose(moveDay(chosen, { months: -1 }))} className="st-hand st-wall-turn"><i aria-hidden="true" /></button>
                      <h2><button ref={titleRef} type="button" aria-label={`${name} ${month.year}. Go to another month`} onClick={() => setView("picker")} className="st-hand">{plan.tight ? name.slice(0, 3) : name} {month.year}</button></h2>
                      <button type="button" aria-label="Next month" onClick={() => choose(moveDay(chosen, { months: 1 }))} className="st-hand st-wall-turn" data-on><i aria-hidden="true" /></button>
                      <button type="button" disabled={chosen === today} onClick={() => choose(today)} className="st-hand st-wall-word">Today</button>
                      {plan.look ? null : <button ref={findRef} type="button" aria-label="Find a note" onClick={() => setView("find")} className="st-hand st-wall-turn"><span aria-hidden="true" className="st-wall-glass" /></button>}
                    </div>
                    <p aria-live="polite" className="sr-only">{name} {month.year}</p>
                    <div style={place({ x: plan.days.x, y: plan.days.y, w: plan.days.w, h: plan.days.h + plan.grid.h })}>
                      <MonthGrid month={month} chosen={chosen} today={today} counts={counts} written={written} words={plan.words} scale={scale} height={plan.grid.h * scale} onChoose={choose} />
                    </div>
                  </>
                )}
                {finding
                  ? <FindNotes notes={store.notes} today={today} style={place(sheet)} onDay={open} onClose={() => back(findRef)}>{over}</FindNotes>
                  : <DayNotes key={chosen} day={chosen} today={today} notes={store.notes} saved={store.saved} large={plan.shape === "wide" ? 3 : 2} scale={scale} style={place(plan.day)} onDay={open} onWrite={() => setHeld(chosen)} />}
              </>
            )}
          </div>
        );
      }}
    </Room>
  );
}
