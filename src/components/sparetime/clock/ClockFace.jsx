import { useState } from "react";
import Display from "@/components/sparetime/clock/Display";
import Places from "@/components/sparetime/clock/Places";
import { clockDigits, momentText, weekdayDate } from "@/lib/clock-format";
import { hereName } from "@/lib/clock-places";

const STEP = 15;
const SPAN = 48 * 60; // today and tomorrow

/** The time here, large, with the time in other places. Another moment can be tried on all of them. */
export default function ClockFace({ clock, now }) {
  const [tried, setTried] = useState(null); // minutes from the start of today, or null for now
  const today = new Date(now);
  const moment = tried === null ? now : new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, tried).getTime();
  const date = new Date(moment);
  const { digits, half } = clockDigits(date.getHours(), date.getMinutes(), clock.hour24);
  const here = hereName();
  const minutes = today.getHours() * 60 + today.getMinutes();
  const spoken = `${momentText(moment, clock.hour24)} ${date.getDate() === today.getDate() ? "today" : "tomorrow"}`;
  return (
    <div className="grid gap-7 window-wide:grid-cols-2">
      <div className="space-y-5">
        <Display digits={digits} side={half} label={momentText(moment, clock.hour24)} seconds={tried === null ? date.getSeconds() : null} above={tried === null ? null : "If it were this time for you"} below={`${weekdayDate(date)}${here ? ` · ${here}` : ""}`} />
        {clock.places.length ? (
          <div className="space-y-1">
            <label className="block text-[15px]">
              <span className="mb-1 block font-semibold">Try another time</span>
              <input type="range" min={0} max={SPAN - STEP} step={STEP} value={tried ?? Math.round(minutes / STEP) * STEP} aria-valuetext={spoken} onChange={(event) => setTried(Number(event.target.value))} className="st-hand block h-11 w-full accent-[var(--st-ink)]" />
            </label>
            <div className="flex items-center justify-between gap-2 text-sm text-[var(--st-ink-soft)]">
              <span>Today</span>
              <button type="button" disabled={tried === null} onClick={() => setTried(null)} className="st-hand st-button">Back to now</button>
              <span>Tomorrow</span>
            </div>
          </div>
        ) : null}
      </div>
      <Places places={clock.places} moment={moment} hour24={clock.hour24} />
    </div>
  );
}
