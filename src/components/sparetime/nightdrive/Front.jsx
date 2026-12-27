import ParkedCar from "@/components/sparetime/nightdrive/ParkedCar";
import { CARS } from "@/lib/night-drive";
import { hasTime, timeText } from "@/lib/night-drive-saved";

const ROW = "flex w-full items-center justify-between gap-4 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] px-4 py-3 text-left";

function Words({ name, line }) {
  return (
    <span className="min-w-0">
      <span className="block font-display text-[1.125rem] leading-tight">{name}</span>
      <span className="mt-1 block text-[15px] text-[var(--st-ink-soft)]">{line}</span>
    </span>
  );
}

/** The front of Night Drive: what sort of drive it's going to be. */
export default function Front({ drives, onChoose }) {
  const times = Object.values(drives.best.hill).filter(Boolean).map(({ time }) => time);
  return (
    <section aria-label="Night Drive" className="mx-auto w-full max-w-[46rem] space-y-4">
      <ParkedCar car={CARS[drives.car]} />
      <div className="space-y-2">
        <button type="button" onClick={() => onChoose("clock")} className={`st-hand ${ROW} bg-[var(--st-surface)] hover:bg-[var(--st-hover)]`}>
          <Words name="Against the clock" line="Six cars, one time round, and your own best beside you." />
          {hasTime(drives) ? <span className="shrink-0 text-right text-[15px] tabular-nums">{timeText(Math.min(...times))}</span> : null}
        </button>
        <div className={`${ROW} border-dashed`}>
          <Words name="With friends" line="Up to four of you on the same road." />
          <span className="shrink-0 text-sm text-[var(--st-ink-soft)]">Still being built</span>
        </div>
        <button type="button" onClick={() => onChoose("free")} className={`st-hand ${ROW} bg-[var(--st-surface)] hover:bg-[var(--st-hover)]`}>
          <Words name="Just Drive" line="No clock. Take any car, and set off from where you like." />
        </button>
      </div>
    </section>
  );
}
