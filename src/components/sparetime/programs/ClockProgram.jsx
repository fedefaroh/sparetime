import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import RadioDock from "@/components/sparetime/RadioDock";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import AlarmView from "@/components/sparetime/clock/AlarmView";
import ClockFace from "@/components/sparetime/clock/ClockFace";
import Instrument from "@/components/sparetime/clock/Instrument";
import StopwatchView from "@/components/sparetime/clock/StopwatchView";
import TimerView from "@/components/sparetime/clock/TimerView";
import Cut from "@/components/sparetime/home/Cut";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { alarmDue, stopwatchNow, timerLeft } from "@/lib/clock-core";
import { drawAlarmClock, drawSandglass, drawShelfClock, drawStopwatch } from "@/lib/clock-pieces";
import { drawClockRoom, planClock } from "@/lib/clock-room";
import { loadClock, setHour24, useClockStore } from "@/lib/clock-store";

const minutesOf = (at) => new Date(at).getHours() * 60 + new Date(at).getMinutes();
const nextAlarm = ({ alarms }) => alarms.map(alarmDue).filter((due) => due !== null).sort((a, b) => a - b)[0];
const VIEWS = [
  { id: "clock", label: "Clock", View: ClockFace, every: 1000, draw: (size, now, clock, part) => drawShelfClock(size, size, { minutes: minutesOf(now), part }) },
  { id: "alarms", label: "Alarms", View: AlarmView, every: 1000, draw: (size, now, clock) => { const due = nextAlarm(clock); return drawAlarmClock(size, size, { minutes: minutesOf(due ?? now), dark: !due }); } },
  { id: "timers", label: "Timers", View: TimerView, every: 250, draw: (size, now, clock, part) => { const next = clock.timers.filter(({ status }) => status === "running").sort((a, b) => a.endAt - b.endAt)[0]; return drawSandglass(size, size, { left: next ? timerLeft(next, now) / Math.max(next.durationMs, timerLeft(next, now), 1) : 0, running: Boolean(next), part }); } },
  { id: "stopwatch", label: "Stopwatch", View: StopwatchView, every: 50, draw: (size, now, clock) => drawStopwatch(size, size, { ms: stopwatchNow(clock.stopwatch, now) }) },
];

/** One of the four things along the bench. The one being held has left its place, and its name is pressed in. */
function OnBench({ plan, place, box, item, open, clock, now, part, onOpen }) {
  const { id, label, draw } = item, held = id === open, second = Math.floor(now / 1000);
  const art = useCallback(() => draw(plan.stand, second * 1000, clock, part), [draw, plan.stand, second, clock, part]);
  return (
    <button type="button" aria-pressed={held} onClick={onOpen} className="st-hand st-vera-thing" style={place(box)}>
      {plan.stand && !held ? <Instrument draw={art} scale={plan.scale} /> : null}
      <span style={{ height: plan.edge * plan.scale }}><Cut>{plan.tight && id === "stopwatch" ? "Watch" : label}</Cut></span>
    </button>
  );
}

/**
 * Clock: Vera's bench. What's being held is large on the left, the rest of its kind stand on the shelves, and the clock, the
 * alarm clock, the sandglass and the stopwatch wait along the bench to be picked up. Everything lives in the clock store and
 * is saved, so it carries on with this closed (ClockWatch rings). The open one is kept in the address (?view=), so a refresh stays on it.
 */
export default function ClockProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const clock = useClockStore();
  const { reduceMotion } = useSparetime();
  const { id: open, View, every } = VIEWS.find(({ id }) => id === search.view) ?? VIEWS[0];
  const [now] = useNow(true, open === "stopwatch" && clock.stopwatch.status !== "running" ? 1000 : every);
  const [held, setHeld] = useState({}); // which one of each kind is in hand, or the likeliest
  const [paper, setPaper] = useState(null); // what's being written, over the shelves
  const back = useRef(false);
  useEffect(() => loadClock(), []);
  useEffect(() => {
    if (paper || !back.current) return;
    back.current = false;
    document.querySelector("[data-paper-key]")?.focus({ preventScroll: true });
  }, [paper]);
  const write = (what) => { back.current = !what; setPaper(what); };
  const show = (id) => {
    setPaper(null);
    navigate({ to: "/program/$programId", params: { programId: "clock" }, search: id === "clock" ? {} : { view: id }, replace: true, state: true });
  };
  return (
    <Room programId="clock" title="Clock" planOf={planClock} draw={drawClockRoom} foot={false} onClose={closeProgram}>
      {({ plan, place, part }) => (clock.ready && now !== null ? (
        <Hour.Provider value={part}>
          <div className="st-vera" data-shape={plan.shape} data-tight={plan.tight || undefined}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
            <div className="st-vera-hours" style={place(plan.hours)}><button type="button" aria-label="Use a 24-hour clock" aria-pressed={clock.hour24} onClick={() => setHour24(!clock.hour24)} className={`st-hand st-button ${clock.hour24 ? "st-on" : ""}`}>{plan.wide ? "24-hour" : "24h"}</button></div>
            <View clock={clock} now={open === "stopwatch" ? Math.max(now, clock.stopwatch.startedAt ?? 0) : now} plan={plan} place={place} part={part} quiet={reduceMotion} held={held[open] ?? null} onHold={(id) => setHeld({ ...held, [open]: id })} paper={paper} onPaper={write} key={open} />
            <nav aria-label="Along the bench">{VIEWS.map((item, i) => <OnBench key={item.id} plan={plan} place={place} box={plan.bench[i]} item={item} open={open} clock={clock} now={now} part={part} onOpen={() => show(item.id)} />)}</nav>
            {clock.saved ? null : <p role="alert" className="st-vera-unsaved">This browser isn’t keeping what you set, so it lasts until you close Sparetime.</p>}
          </div>
        </Hour.Provider>
      ) : null)}
    </Room>
  );
}
