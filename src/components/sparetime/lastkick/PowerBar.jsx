import { SCENES } from "@/lib/lastkick-engine";

/** Charge meter. The tick marks the power below which the ball falls short. */
export default function PowerBar({ power, scene }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 shrink-0">Power</span>
      <div
        role="progressbar"
        aria-label="Kick power"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={power}
        className="relative h-4 flex-1 border border-[var(--st-border-strong)] bg-[var(--st-surface)]"
      >
        <div className="h-full bg-[var(--st-ink)]" style={{ width: `${power}%` }} />
        <div
          aria-hidden="true"
          className="absolute -top-1 bottom-[-4px] w-0.5 bg-[var(--st-ink)] outline outline-1 outline-[var(--st-surface)]"
          style={{ left: `${SCENES[scene].lo * 100}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-right tabular-nums">{power}%</span>
    </div>
  );
}