import { useEffect, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ClockFace from "@/components/sparetime/clock/ClockFace";
import StopwatchView from "@/components/sparetime/clock/StopwatchView";
import TimerView from "@/components/sparetime/clock/TimerView";
import ViewSwitch from "@/components/sparetime/clock/ViewSwitch";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useNow } from "@/hooks/useNow";
import { syncTimer, timerNow, useClockStore } from "@/lib/clock-store";

/**
 * Clock: Clock, Timer and Stopwatch in one window. The timing state lives in the
 * clock store, so it keeps running while this window is closed. The display
 * interval below only runs while a visible view has something that changes.
 */
export default function ClockProgram() {
  const closeProgram = useCloseProgram();
  const clock = useClockStore();
  const [view, setView] = useState("clock");

  const timerRunning = clock.timer.status === "running";
  const stopwatchRunning = clock.stopwatch.status === "running";
  const active =
    view === "clock" ||
    (view === "timer" && timerRunning) ||
    (view === "stopwatch" && stopwatchRunning);
  const interval = view === "stopwatch" ? 50 : view === "clock" ? 500 : 250;
  const [now, refresh] = useNow(active, interval);

  // Record a timer that finished while the window was closed or another view was open.
  useEffect(() => {
    if (now !== null) syncTimer(now);
  }, [now]);

  const timerDone = timerNow(clock.timer, now ?? Date.now()).status === "done";

  return (
    <ProgramWindow title="Clock" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[26rem] space-y-2">
        <ViewSwitch view={view} onChange={setView} timerDone={timerDone} />
        {view === "clock" ? <ClockFace now={now} /> : null}
        {view === "timer" ? <TimerView clock={clock} now={now} refresh={refresh} /> : null}
        {view === "stopwatch" ? <StopwatchView clock={clock} now={now} refresh={refresh} /> : null}
      </div>
    </ProgramWindow>
  );
}