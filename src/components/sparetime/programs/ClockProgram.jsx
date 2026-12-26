import { useEffect } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import AlarmView from "@/components/sparetime/clock/AlarmView";
import ClockFace from "@/components/sparetime/clock/ClockFace";
import StopwatchView from "@/components/sparetime/clock/StopwatchView";
import TimerView from "@/components/sparetime/clock/TimerView";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { loadClock, setClockSound, setHour24, useClockStore } from "@/lib/clock-store";

const VIEWS = [
  { id: "clock", label: "Clock", View: ClockFace, every: 250 },
  { id: "alarms", label: "Alarms", View: AlarmView, every: 1000 },
  { id: "timers", label: "Timers", View: TimerView, every: 250 },
  { id: "stopwatch", label: "Stopwatch", View: StopwatchView, every: 50 },
];

/**
 * Clock: the time here and in other places, alarms, timers and a stopwatch. Everything lives in
 * the clock store and is saved, so it carries on with this window closed (ClockWatch rings).
 * The open view is kept in the address (?view=), so a refresh stays on it.
 */
export default function ClockProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const clock = useClockStore();
  const { id: open, View, every } = VIEWS.find(({ id }) => id === search.view) ?? VIEWS[0];
  const [now] = useNow(open !== "stopwatch" || clock.stopwatch.status === "running", every);
  useEffect(() => loadClock(), []);
  const show = (id) => navigate({ to: "/program/$programId", params: { programId: "clock" }, search: id === "clock" ? {} : { view: id }, replace: true, state: true });

  const menuItems = [
    { label: clock.hour24 ? "Use AM and PM" : "Use a 24-hour clock", onSelect: () => setHour24(!clock.hour24) },
    { label: clock.sound ? "Turn Clock’s sound off" : "Turn Clock’s sound on", onSelect: () => setClockSound(!clock.sound) },
  ];
  return (
    <ProgramWindow title="Clock" menuItems={menuItems} onClose={closeProgram}>
      <div className="st-clock space-y-6">
        <div role="group" aria-label="Parts of Clock" className="grid grid-cols-4 gap-1.5">
          {VIEWS.map(({ id, label }) => <button key={id} type="button" aria-pressed={id === open} onClick={() => show(id)} className={`st-hand st-button px-1 text-[13px] sm:text-[15px] ${id === open ? "st-on" : ""}`}>{label}</button>)}
        </div>
        {clock.ready && !clock.saved ? <p role="alert" className="text-[15px]">This browser isn’t keeping what you set, so it lasts until you close Sparetime.</p> : null}
        {clock.ready && now !== null ? <View clock={clock} now={open === "stopwatch" ? Math.max(now, clock.stopwatch.startedAt ?? 0) : now} /> : null}
      </div>
    </ProgramWindow>
  );
}
