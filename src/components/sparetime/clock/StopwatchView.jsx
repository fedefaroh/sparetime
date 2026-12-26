import Display from "@/components/sparetime/clock/Display";
import { MOST, stopwatchNow } from "@/lib/clock-core";
import { formatStopwatch } from "@/lib/clock-format";
import { addLap, pauseStopwatch, resetStopwatch, startStopwatch } from "@/lib/clock-store";

export default function StopwatchView({ clock, now }) {
  const { stopwatch } = clock;
  const { status, laps } = stopwatch;
  const total = stopwatchNow(stopwatch, now);
  const running = status === "running";
  return (
    <div className="grid gap-7 window-wide:grid-cols-2">
      <div className="space-y-5">
        <Display digits={formatStopwatch(total)} label={`Stopwatch, ${formatStopwatch(total)}`} below={running ? "Running" : status === "paused" ? "Paused" : "Ready"} />
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={running ? pauseStopwatch : startStopwatch} className="st-hand st-button st-button-primary min-w-[6.5rem]">{running ? "Pause" : status === "paused" ? "Carry on" : "Start"}</button>
          {running ? <button type="button" disabled={laps.length >= MOST.laps} onClick={addLap} className="st-hand st-button">Lap</button> : null}
          {status === "paused" ? <button type="button" onClick={resetStopwatch} className="st-hand st-button">Reset</button> : null}
        </div>
      </div>
      <section aria-labelledby="clock-laps" className="space-y-2">
        <h3 id="clock-laps" className="text-[1.125rem] font-semibold">Laps</h3>
        {laps.length ? (
          <table className="w-full text-left text-[15px] tabular-nums">
            <thead className="text-sm text-[var(--st-ink-soft)]"><tr>{["Lap", "Time", "Total"].map((name) => <th key={name} scope="col" className="py-1 font-normal">{name}</th>)}</tr></thead>
            <tbody>
              {laps.map((lap, index) => [index + 1, lap - (laps[index - 1] ?? 0), lap]).reverse().map(([number, time, at]) => (
                <tr key={number} className="border-t border-[var(--st-line)]"><td className="py-2">{number}</td><td>{formatStopwatch(time)}</td><td>{formatStopwatch(at)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-[15px] text-[var(--st-ink-soft)]">Press Lap while it runs to mark a moment. It carries on if you close Clock or refresh.</p>}
      </section>
    </div>
  );
}
