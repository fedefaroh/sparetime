import { formatStopwatch } from "@/lib/clock-format";
import { pauseStopwatch, resetStopwatch, startStopwatch, stopwatchNow } from "@/lib/clock-store";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] min-w-[6rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

export default function StopwatchView({ clock, now, refresh }) {
  const { stopwatch } = clock;
  const elapsed = stopwatchNow(stopwatch, now ?? Date.now());
  const act = (fn) => {
    fn();
    refresh();
  };

  return (
    <div className="space-y-4 py-6 text-center">
      <p className="font-display text-[2rem] leading-tight tabular-nums sm:text-[3rem]" aria-label="Stopwatch elapsed">
        {formatStopwatch(elapsed)}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {stopwatch.status === "running" ? (
          <button type="button" className={BUTTON} onClick={() => act(pauseStopwatch)}>
            Pause
          </button>
        ) : (
          <button type="button" className={BUTTON} onClick={() => act(startStopwatch)}>
            {stopwatch.status === "paused" ? "Resume" : "Start"}
          </button>
        )}
        {stopwatch.status !== "idle" ? (
          <button type="button" className={BUTTON} onClick={() => act(resetStopwatch)}>
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}