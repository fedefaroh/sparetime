import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import Parts from "@/components/sparetime/nightdrive/Parts";
import { CARS } from "@/lib/night-drive";
import { dayText } from "@/lib/night-drive-attempts";
import { JOBS, clockText } from "@/lib/night-drive-jobs";
import { ROADS } from "@/lib/night-drive-roads";
import { bestParts, hasTime, quickestOn, timeText, timesOn } from "@/lib/night-drive-saved";
import { isDone } from "@/lib/night-drive-shift";
import { WEATHERS } from "@/lib/night-drive-sky";

const FIRST = 8; // of the times lately, before you ask for the rest
const inWeather = (weather) => WEATHERS.find(({ id }) => id === weather).name;

/** The jobs you've done, and how long each took. */
function Jobs({ shift }) {
  const done = JOBS.filter(({ id }) => isDone(shift.jobs[id]));
  if (!done.length) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-[15px] font-semibold">Jobs done, {done.length} of {JOBS.length}</h3>
      <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
        {done.map((job) => {
          const { time, times, car } = shift.jobs[job.id];
          return (
            <li key={job.id} className="py-2.5 text-[15px]">
              <p className="flex items-baseline justify-between gap-4"><b className="font-semibold">{job.name}</b><span className="tabular-nums">{clockText(time)}</span></p>
              <p className="tabular-nums text-[var(--st-ink-soft)]">In {CARS[car].name.replace("The", "the")}, with {clockText(job.allow * 1000)} allowed.{times ? ` ${job.calls.map(({ name }, i) => `${name}, ${clockText(times[i])}`).join(". ")}.` : ""}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Your times: the jobs, and the laps against the clock from before there were jobs, which are kept but aren't added to. */
export default function Times({ shift, drives, attempts, onBack }) {
  return (
    <section aria-label="Your times" className="mx-auto w-full max-w-[46rem] space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="text-[15px] font-semibold">Your times</h2>
      </div>
      <Jobs shift={shift} />
      {hasTime(drives) || attempts.length ? <Before drives={drives} attempts={attempts} /> : null}
    </section>
  );
}

/** Laps from before: every best time there is on a road, quickest first, and the last times round. */
function Before({ drives, attempts }) {
  const driven = ROADS.filter(({ id }) => quickestOn(drives, id) || attempts.some(({ road }) => road === id));
  const [road, setRoad] = useState(driven.some(({ id }) => id === drives.road) ? drives.road : driven[0].id);
  const [all, setAll] = useState(false);
  const [now] = useState(() => Date.now());
  const times = timesOn(drives, road);
  const lately = attempts.filter((each) => each.road === road);
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-[15px] font-semibold">Laps from before</h3>
        <p className="text-[15px] text-[var(--st-ink-soft)]">Your times round each road, from before there were jobs. They’re all kept.</p>
      </div>
      <Choice label="Road" options={driven.map(({ id, name }) => [id, name])} value={road} onChange={(id) => { setRoad(id); setAll(false); }} />
      {times.length ? (
        <div className="space-y-2">
          <h4 className="text-[15px] font-semibold">Your best</h4>
          <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
            {times.map(({ car, weather, time }) => {
              const parts = bestParts(drives, road, car, weather);
              const together = parts?.reduce((sum, part) => sum + part, 0);
              return (
              <li key={`${car} ${weather}`} className="space-y-3 py-3">
                <div className="flex items-center gap-4 text-[15px]">
                  <span className="min-w-0 flex-1 font-semibold">{CARS[car].name}<span className="block text-sm font-normal text-[var(--st-ink-soft)]">{inWeather(weather)}</span></span>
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
          <h4 className="text-[15px] font-semibold">The last ones</h4>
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
    </div>
  );
}
