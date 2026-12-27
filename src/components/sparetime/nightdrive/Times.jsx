import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import Parts from "@/components/sparetime/nightdrive/Parts";
import { CARS } from "@/lib/night-drive";
import { dayText } from "@/lib/night-drive-attempts";
import { ROADS } from "@/lib/night-drive-roads";
import { bestParts, quickestOn, timeText, timesOn } from "@/lib/night-drive-saved";
import { WEATHERS } from "@/lib/night-drive-sky";

const FIRST = 8; // of the times lately, before you ask for the rest
const inWeather = (weather) => WEATHERS.find(({ id }) => id === weather).name;

/** Every best time there is on a road, quickest first, and every time round lately. Pressing Beat it sets off to beat one. */
export default function Times({ drives, attempts, onBack, onBeat }) {
  const driven = ROADS.filter(({ id }) => quickestOn(drives, id) || attempts.some(({ road }) => road === id));
  const [road, setRoad] = useState(driven.some(({ id }) => id === drives.road) ? drives.road : driven[0].id);
  const [all, setAll] = useState(false);
  const [now] = useState(() => Date.now());
  const times = timesOn(drives, road);
  const lately = attempts.filter((each) => each.road === road);
  return (
    <section aria-label="Your times" className="mx-auto w-full max-w-[46rem] space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="text-[15px] font-semibold">Your times</h2>
      </div>
      <Choice label="Road" options={driven.map(({ id, name }) => [id, name])} value={road} onChange={(id) => { setRoad(id); setAll(false); }} />
      {times.length ? (
        <div className="space-y-2">
          <h3 className="text-[15px] font-semibold">Your best</h3>
          <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
            {times.map(({ car, weather, time }) => {
              const parts = bestParts(drives, road, car, weather);
              const together = parts?.reduce((sum, part) => sum + part, 0);
              return (
              <li key={`${car} ${weather}`} className="space-y-3 py-3">
                <div className="flex items-center gap-4 text-[15px]">
                  <span className="min-w-0 flex-1 font-semibold">{CARS[car].name}<span className="block text-sm font-normal text-[var(--st-ink-soft)]">{inWeather(weather)}</span></span>
                  <button type="button" aria-label={`Try to beat ${timeText(time)} in ${CARS[car].name}`} onClick={() => onBeat({ road, car, weather, beside: "best" })} className="st-hand st-button">Beat it</button>
                </div>
                <Parts road={road} times={parts} whole={time} />
                {together < time ? <p className="text-[15px]">Your best parts together make {timeText(together)}.</p> : null}
              </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {lately.length ? (
        <div className="space-y-2">
          <h3 className="text-[15px] font-semibold">Lately</h3>
          <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
            {lately.slice(0, all ? undefined : FIRST).map(({ car, weather, time, at, paused, best }, i) => (
              <li key={`${at} ${i}`} className="flex items-center gap-4 py-2 text-[15px]">
                <span className="w-16 shrink-0 tabular-nums">{timeText(time)}</span>
                <span className="min-w-0 flex-1">{CARS[car].name}<span className="block text-sm text-[var(--st-ink-soft)]">{inWeather(weather)}</span></span>
                <span className="text-right">{dayText(at, now)}{paused || best ? <span className="block text-sm text-[var(--st-ink-soft)]">{paused ? "Paused, so not counted" : "A new best"}</span> : null}</span>
              </li>
            ))}
          </ul>
          {!all && lately.length > FIRST ? <button type="button" onClick={() => setAll(true)} className="st-hand st-button">Show all {lately.length}</button> : null}
        </div>
      ) : null}
    </section>
  );
}
