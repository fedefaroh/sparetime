import { useState } from "react";
import { formatHms } from "@/lib/clock-format";
import {
  pauseTimer,
  resetTimer,
  resumeTimer,
  setTimerInput,
  startTimer,
  timerNow,
} from "@/lib/clock-store";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] min-w-[6rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

const FIELDS = [
  { id: "h", label: "Hours" },
  { id: "m", label: "Minutes" },
  { id: "s", label: "Seconds" },
];

export default function TimerView({ clock, now, refresh }) {
  const [message, setMessage] = useState("");
  const { status, remainingMs } = timerNow(clock.timer, now ?? Date.now());
  const idle = status === "idle";

  const idleSeconds = (() => {
    const { h, m, s } = clock.inputs;
    return (Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1;
  })();
  const shown = idle ? idleSeconds : Math.ceil(remainingMs / 1000);
  const invalid = idle && message !== "";

  const act = (fn) => {
    setMessage(fn() ?? "");
    refresh();
  };

  return (
    <div className="space-y-4 py-4 text-center">
      {status === "done" ? (
        <p role="alert" className="rounded-[var(--st-radius)] border border-[var(--st-ink)] bg-[var(--st-selected)] px-3 py-2 text-sm font-semibold text-[var(--st-selected-text)]">
          Time's up. The timer has finished.
        </p>
      ) : null}

      <p className="font-display text-[2rem] leading-tight tabular-nums sm:text-[3rem]" aria-label="Timer remaining">
        {formatHms(shown)}
      </p>

      {idle ? (
        <div className="grid grid-cols-3 gap-2 text-left">
          {FIELDS.map((field) => (
            <label key={field.id} className="block text-xs uppercase tracking-[0.14em] text-[var(--st-ink-soft)]">
              {field.label}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                value={clock.inputs[field.id]}
                aria-invalid={invalid || undefined}
                onChange={(event) => {
                  setMessage("");
                  setTimerInput(field.id, event.target.value);
                }}
                className="mt-1 min-h-[2.75rem] w-full cursor-text border border-[var(--st-border-strong)] bg-[var(--st-field)] px-2 text-center text-lg tracking-normal text-[var(--st-ink)] tabular-nums"
              />
            </label>
          ))}
        </div>
      ) : null}

      {message ? (
        <p role="alert" className="text-sm">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3">
        {status === "idle" ? (
          <button type="button" className={BUTTON} onClick={() => act(startTimer)}>
            Start
          </button>
        ) : null}
        {status === "running" ? (
          <button type="button" className={BUTTON} onClick={() => act(pauseTimer)}>
            Pause
          </button>
        ) : null}
        {status === "paused" ? (
          <button type="button" className={BUTTON} onClick={() => act(resumeTimer)}>
            Resume
          </button>
        ) : null}
        {status !== "idle" ? (
          <button type="button" className={BUTTON} onClick={() => act(resetTimer)}>
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}