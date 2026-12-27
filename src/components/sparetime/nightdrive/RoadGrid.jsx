import { ROADS, outlineOf } from "@/lib/night-drive-roads";
import { quickestOn, timeText } from "@/lib/night-drive-saved";

const SIZE = 56;
const SHAPES = Object.fromEntries(ROADS.map((road) => [road.id, outlineOf(road, SIZE - 8).map(([x, y]) => [(x + 4).toFixed(1), (y + 4).toFixed(1)])]));

/** The six roads, each with its shape from above. The dot is where it starts. */
export default function RoadGrid({ value, drives, onChange }) {
  return (
    <div role="group" aria-label="Road" className="grid gap-2 sm:grid-cols-2">
      {ROADS.map(({ id, name, kind, length }) => {
        const quickest = quickestOn(drives, id);
        const shape = SHAPES[id];
        return (
          <button
            key={id}
            type="button"
            aria-pressed={id === value}
            onClick={() => onChange(id)}
            className={`st-hand flex min-w-0 items-center gap-3 rounded-[var(--st-radius-lg)] border p-2.5 text-left ${id === value ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}
          >
            <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="shrink-0">
              <polygon points={shape.map((point) => point.join()).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <circle cx={shape[0][0]} cy={shape[0][1]} r="3.5" fill="currentColor" />
            </svg>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">{name}</span>
              <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{kind}</span>
              <span className="block text-sm font-normal tabular-nums text-[var(--st-ink-soft)]">{(length / 1609.3).toFixed(1)} miles{quickest ? `. Your best ${timeText(quickest.time)}` : ""}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
