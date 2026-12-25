import { setSleep } from "@/lib/playback";
import { SLEEP_CHOICES } from "@/lib/radio-stations";

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Off, or a time after which Radio fades away. It names the time and never counts down. */
export default function SleepTimer({ minutes, endsAt }) {
  return (
    <div>
      <label className="flex min-h-[var(--st-touch)] items-center justify-between gap-3 text-[15px]">
        Sleep timer
        <select
          value={minutes ?? 0}
          onChange={(event) => setSleep(Number(event.target.value) || null)}
          className="st-hand min-h-[var(--st-touch)] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-2 text-base"
        >
          <option value={0}>Off</option>
          {SLEEP_CHOICES.map((choice) => <option key={choice} value={choice}>{choice} minutes</option>)}
        </select>
      </label>
      <p role="status" className="text-sm text-[var(--st-ink-soft)] empty:hidden">{endsAt ? `Radio stops at ${clock(endsAt)}.` : ""}</p>
    </div>
  );
}
