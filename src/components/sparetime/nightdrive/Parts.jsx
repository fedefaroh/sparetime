import { findRoad } from "@/lib/night-drive-roads";
import { timeText } from "@/lib/night-drive-saved";

/** A road's three parts and the whole way round, side by side. `times` are the three parts' or null; a time that isn't there says so. */
export default function Parts({ road, times, whole }) {
  const all = [...findRoad(road).parts.names.map((name, i) => [name, times?.[i]]), ["The whole way", whole]];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
      {all.map(([name, time]) => (
        <div key={name} className="min-w-0">
          <dt className="truncate text-sm text-[var(--st-ink-soft)]">{name}</dt>
          <dd className="text-[15px] font-semibold tabular-nums">{time ? timeText(time) : <span className="font-normal text-[var(--st-ink-soft)]">Not yet</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
