import { clockDate, clockTime } from "@/lib/clock-format";

export default function ClockFace({ now }) {
  const date = now === null ? null : new Date(now);
  return (
    <div className="py-6 text-center">
      <p className="font-display text-[2rem] leading-tight tabular-nums sm:text-[3rem]">
        {date ? clockTime(date) : "--:--:--"}
      </p>
      <p className="mt-2 min-h-[1.25rem] text-sm text-[var(--st-ink-soft)]">
        {date ? clockDate(date) : ""}
      </p>
    </div>
  );
}