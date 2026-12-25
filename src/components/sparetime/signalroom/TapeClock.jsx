import { LENGTH, clockTime } from "@/lib/signal-room-script";

const STEP = 15; // seconds

/** The time on the tape, and winding it to anywhere already reached. */
export default function TapeClock({ position, reach, onWind }) {
  return (
    <div role="group" aria-label="Tape" className="space-y-2">
      <div className="flex items-center gap-3">
        <button type="button" disabled={position === 0} aria-label="Back 15 seconds" onClick={() => onWind(position - STEP)} className="st-hand st-button">Back</button>
        <p className="flex-1 text-center font-display text-[1.375rem] tabular-nums leading-none">{clockTime(position, true)}</p>
        <button type="button" disabled={position >= reach} aria-label="Forward 15 seconds" onClick={() => onWind(position + STEP)} className="st-hand st-button">Forward</button>
      </div>
      <div>
        <input
          type="range"
          min={0}
          max={LENGTH}
          step={1}
          value={position}
          aria-label="Time on the tape"
          aria-valuetext={clockTime(position, true)}
          onChange={(event) => onWind(Number(event.target.value))}
          className="st-hand block h-8 w-full accent-[var(--st-ink)]"
        />
        <p className="flex justify-between text-sm tabular-nums text-[var(--st-ink-soft)]">
          <span>{clockTime(0)}</span>
          <span>{reach > 0 && reach < LENGTH ? `Winds as far as ${clockTime(reach, true)}` : null}</span>
          <span>{clockTime(LENGTH)}</span>
        </p>
      </div>
    </div>
  );
}
