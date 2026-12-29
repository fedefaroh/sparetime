import { useEffect, useRef, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import JobHill from "@/components/sparetime/nightdrive/JobHill";
import Parts from "@/components/sparetime/nightdrive/Parts";
import Picture from "@/components/sparetime/nightdrive/Picture";
import { CARS } from "@/lib/night-drive";
import { dayText } from "@/lib/night-drive-attempts";
import { JOBS, callText, clockText, findJob, middleOf } from "@/lib/night-drive-jobs";
import { ROADS } from "@/lib/night-drive-roads";
import { bestParts, hasTime, quickestOn, timeText, timesOn } from "@/lib/night-drive-saved";
import { doneCount, isDone } from "@/lib/night-drive-shift";
import { WEATHERS } from "@/lib/night-drive-sky";

const SHORT = 14; // metres before the last place, where the photograph is taken
const FIRST = 8; // of the times lately, before you ask for the rest
const inWeather = (weather) => WEATHERS.find(({ id }) => id === weather).name;

const inThe = (car) => CARS[car].name.replace("The", "the");

/** A job's own page: a photograph from the end of it, your time, the way it went and when you got to each place. */
function Page({ job, kept }) {
  if (!isDone(kept)) return (
    <>
      <h3 className="font-display text-[1.375rem] leading-tight">{job.name}</h3>
      <p className="mt-3 text-base">{kept?.late ? "You got there late, so it isn’t done yet." : "Not done yet."} This page is waiting for it.</p>
    </>
  );
  const { time, times, car } = kept;
  return (
    <>
      <h3 className="font-display text-[1.375rem] leading-tight">{job.name}</h3>
      <div className="st-night-photo"><Picture still car={car} road={job.road} at={middleOf(job.calls.at(-1)) - SHORT} time={job.time} weather={job.weather} className="st-night-photo-in" /></div>
      <p className="flex flex-wrap items-baseline gap-x-3 text-base"><b className="font-display text-[1.875rem] font-semibold leading-none tabular-nums">{clockText(time)}</b><span className="tabular-nums">in {inThe(car)}, with {clockText(job.allow * 1000)} allowed</span></p>
      <JobHill job={job} />
      <ol className="st-night-reached">
        {job.calls.map((call, i) => <li key={call.name}><span>{i + 1}. {callText(call)}</span>{times ? <span className="tabular-nums">{clockText(times[i])}</span> : null}</li>)}
      </ol>
    </>
  );
}

/**
 * Your times, in a logbook: the jobs on one page and the one you've picked on the other, and a page for the laps against
 * the clock from before there were jobs, which are kept but aren't added to. On a phone there's one page at a time.
 * `onAgain` is given the job to drive again.
 */
export default function Times({ shift, drives, attempts, news, onBack, onAgain }) {
  const rootRef = useRef(null);
  const pageRef = useRef(null);
  const hasLaps = hasTime(drives) || attempts.length > 0;
  const [id, setId] = useState(() => (isDone(shift.jobs[shift.on]) ? shift.on : JOBS.find((job) => isDone(shift.jobs[job.id]))?.id ?? shift.on));
  const [laps, setLaps] = useState(hasLaps && doneCount(shift) === 0);
  const [turned, setTurned] = useState(false); // on a phone, whether you're on the second page
  const job = findJob(id);
  const kept = shift.jobs[id];
  const turnTo = (next) => {
    setLaps(next === null);
    if (next) setId(next);
    setTurned(true);
  };
  useEffect(() => {
    if (pageRef.current) pageRef.current.scrollTop = 0;
  }, [id, laps]);
  // On a phone the page you pressed goes away, so the focus goes to what's there now.
  useEffect(() => {
    if (document.activeElement?.offsetParent && rootRef.current?.contains(document.activeElement)) return;
    [...(rootRef.current?.querySelectorAll(turned ? ".st-night-log-list" : '.st-night-log [aria-pressed="true"], .st-night-log-out') ?? [])].find((each) => each.offsetParent)?.focus({ preventScroll: true });
  }, [turned]);
  return (
    <section ref={rootRef} aria-label="Your times" className="st-night-ready mx-auto w-full max-w-[68rem]">
      {news}
      <div className={`st-night-logbook ${turned ? "st-night-log-turned" : ""}`}>
        <div className="st-night-book">
          <div className="st-night-page">
            <div className="flex items-baseline justify-between gap-3 border-b-2 border-[var(--st-ink)] pb-1.5">
              <h2 className="font-display text-[1.375rem] leading-tight">Your times</h2>
              <p className="text-[15px] tabular-nums">{doneCount(shift)} of {JOBS.length} jobs</p>
            </div>
            <ol aria-label="Jobs" className="st-night-log">
              {JOBS.map((each) => {
                const done = isDone(shift.jobs[each.id]) ? shift.jobs[each.id] : null;
                return (
                  <li key={each.id}>
                    <button type="button" aria-pressed={!laps && each.id === id} onClick={() => turnTo(each.id)} className="st-hand">
                      <span className="min-w-0">{each.name}</span>
                      <span className="text-sm">{done ? CARS[done.car].name.replace("The ", "") : ""}</span>
                      <span className="text-right font-semibold tabular-nums">{done ? clockText(done.time) : <><span aria-hidden="true">–</span><span className="sr-only">Not done yet</span></>}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {hasLaps ? <button type="button" aria-pressed={laps} onClick={() => turnTo(null)} className={`st-hand st-button mt-2 flex-none ${laps ? "st-on" : ""}`}>Laps from before</button> : null}
          </div>
          <div ref={pageRef} className="st-night-page">
            {laps ? <Before drives={drives} attempts={attempts} /> : <Page job={job} kept={kept} />}
          </div>
        </div>
        <div className="st-night-acts">
          <button type="button" onClick={onBack} className="st-hand st-button st-night-log-out">Back</button>
          <button type="button" onClick={() => setTurned(false)} className="st-hand st-button st-night-log-list">All your times</button>
          {!laps && isDone(kept) ? <button type="button" onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={() => onAgain(id)} className="st-hand st-button st-night-log-again">Drive it again</button> : null}
        </div>
      </div>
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
        <h3 className="font-display text-[1.375rem] leading-tight">Laps from before</h3>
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
