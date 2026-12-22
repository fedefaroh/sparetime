import { useId } from "react";
import { SELF_TIMER_OPTIONS } from "@/lib/capture-sequence";

/** Self-timer: Off, 3 seconds or 10 seconds, as a radio group. */
export default function SelfTimerControl({ value, onChange, disabled = false }) {
  const name = useId();
  const labelId = `${name}-label`;
  return (
    <div role="radiogroup" aria-labelledby={labelId} className="flex items-center gap-2">
      <span id={labelId} className="text-sm text-[var(--st-ink-soft)]">
        Self-timer
      </span>
      <div className="flex overflow-hidden rounded-[var(--st-radius)] border-2 border-[var(--st-outline-color)]">
        {SELF_TIMER_OPTIONS.map((seconds) => (
          <label key={seconds} className="relative border-l-2 border-[var(--st-outline-color)] first:border-l-0">
            <input
              type="radio"
              name={name}
              value={seconds}
              checked={value === seconds}
              onChange={() => onChange(seconds)}
              disabled={disabled}
              aria-label={seconds === 0 ? "Off" : `${seconds} seconds`}
              className="peer sr-only"
            />
            <span className="st-hand flex min-h-[2.5rem] min-w-[3rem] items-center justify-center bg-[var(--st-surface)] px-3 text-sm font-semibold text-[var(--st-ink)] peer-checked:bg-[var(--st-selected)] peer-checked:text-[var(--st-selected-text)] peer-disabled:opacity-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 peer-focus-visible:outline-[var(--st-focus)]">
              {seconds === 0 ? "Off" : `${seconds}s`}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}