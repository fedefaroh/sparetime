import { useCallback, useState } from "react";
import Held from "@/components/sparetime/clock/Held";
import Paper from "@/components/sparetime/clock/Paper";
import { MOST, stopwatchNow } from "@/lib/clock-core";
import { formatStopwatch } from "@/lib/clock-format";
import { drawStopwatch } from "@/lib/clock-pieces";
import { addLap, pauseStopwatch, resetStopwatch, startStopwatch } from "@/lib/clock-store";

export default function StopwatchView({ clock, now, plan, place, quiet }) {
  const [down, setDown] = useState(false); // its crown, while it's pressed
  const { stopwatch } = clock, { status, laps } = stopwatch, running = status === "running";
  const total = formatStopwatch(stopwatchNow(stopwatch, now));
  const draw = useCallback((at) => drawStopwatch(plan.held.w, plan.held.h, { ms: stopwatchNow(stopwatch, at), down }), [plan, stopwatch, down]);
  const go = running ? pauseStopwatch : startStopwatch, crown = { onPointerDown: () => setDown(true), onPointerUp: () => setDown(false), onPointerLeave: () => setDown(false), onPointerCancel: () => setDown(false) };
  return (
    <>
      <Held plan={plan} place={place} draw={draw} every={running ? (quiet ? 1000 : 50) : 0} now={now} onPress={go} label="The stopwatch" title={total} about={running ? "Running" : status === "paused" ? "Paused" : "Ready"}>
        <button type="button" {...crown} onClick={go} className="st-hand st-button">{running ? "Pause" : status === "paused" ? "Carry on" : "Start"}</button>
        {running ? <button type="button" disabled={laps.length >= MOST.laps} onClick={addLap} className="st-hand st-button">Lap</button> : null}
        {status === "paused" ? <button type="button" onClick={resetStopwatch} className="st-hand st-button">Reset</button> : null}
      </Held>
      <Paper plan={plan} place={place} title="Laps">
        {laps.length ? (
          <table>
            <thead><tr>{["Lap", "Time", "Total"].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>
              {laps.map((lap, index) => [index + 1, lap - (laps[index - 1] ?? 0), lap]).reverse().map(([number, time, at]) => <tr key={number}><td>{number}</td><td>{formatStopwatch(time)}</td><td>{formatStopwatch(at)}</td></tr>)}
            </tbody>
          </table>
        ) : <p>Press Lap while it runs and the time is written here. It carries on if you close Clock or refresh.</p>}
      </Paper>
    </>
  );
}
