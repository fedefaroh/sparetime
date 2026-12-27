import { useState } from "react";
import { CARS } from "@/lib/night-drive";
import { ROADS } from "@/lib/night-drive-roads";
import { quickestOn, timeText } from "@/lib/night-drive-saved";
import { WEATHERS } from "@/lib/night-drive-sky";
import Choice from "@/components/sparetime/game/Choice";

/** Every best time there is on a road, quickest first. Pressing one sets off to beat it. */
export default function Times({ drives, onBack, onBeat }) {
  const driven = ROADS.filter(({ id }) => quickestOn(drives, id));
  const [road, setRoad] = useState(driven.some(({ id }) => id === drives.road) ? drives.road : driven[0].id);
  const times = Object.entries(drives.best).map(([name, best]) => ({ name, ...best, parts: name.split("/") })).filter(({ parts }) => parts[0] === road).sort((a, b) => a.time - b.time);
  return (
    <section aria-label="Your times" className="mx-auto w-full max-w-[46rem] space-y-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="text-[15px] font-semibold">Your times</h2>
      </div>
      <Choice label="Road" options={driven.map(({ id, name }) => [id, name])} value={road} onChange={setRoad} />
      <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
        {times.map(({ name, time, parts: [, car, weather] }) => (
          <li key={name} className="flex items-center gap-4 py-2 text-[15px]">
            <span className="w-16 shrink-0 font-semibold tabular-nums">{timeText(time)}</span>
            <span className="min-w-0 flex-1">{CARS[car].name}<span className="block text-sm text-[var(--st-ink-soft)]">{WEATHERS.find(({ id }) => id === weather).name}</span></span>
            <button type="button" aria-label={`Try to beat ${timeText(time)} in ${CARS[car].name}`} onClick={() => onBeat({ road, car, weather, beside: "best" })} className="st-hand st-button">Beat it</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
