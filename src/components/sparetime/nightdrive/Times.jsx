import { useCallback, useLayoutEffect, useRef, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import JobHill from "@/components/sparetime/nightdrive/JobHill";
import Parts from "@/components/sparetime/nightdrive/Parts";
import Picture from "@/components/sparetime/nightdrive/Picture";
import Room from "@/components/sparetime/room/Room";
import { CARS } from "@/lib/night-drive";
import { dayText } from "@/lib/night-drive-attempts";
import { createDesk } from "@/lib/night-drive-desk";
import { JOBS, callText, clockText, findJob, middleOf } from "@/lib/night-drive-jobs";
import { planTimes } from "@/lib/night-drive-room";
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
      <div className="st-night-head"><h2>{job.name}</h2></div>
      <div aria-hidden="true" className="st-night-empty" />
      <p>{kept?.late ? "You got there late, so it isn’t done yet." : "Not done yet."} This page is waiting for it.</p>
    </>
  );
  const { time, times, car } = kept;
  return (
    <>
      <div className="st-night-head"><h2>{job.name}</h2></div>
      <div className="st-night-photo"><Picture still car={car} road={job.road} at={middleOf(job.calls.at(-1)) - SHORT} time={job.time} weather={job.weather} className="st-night-photo-in" /></div>
      <p className="st-night-time"><b>{clockText(time)}</b><span>in {inThe(car)}, with {clockText(job.allow * 1000)} allowed</span></p>
      <JobHill job={job} />
      <ol className="st-night-reached">
        {job.calls.map((call, i) => <li key={call.name}><span>{i + 1}. {callText(call)}</span>{times ? <b>{clockText(times[i])}</b> : null}</li>)}
      </ol>
    </>
  );
}

/** The jobs, on the first page. `id` is the one that's open, or null for the laps from before. */
function Jobs({ shift, id, hasLaps, onTurn }) {
  return (
    <>
      <div className="st-night-head"><h2>The jobs</h2>{hasLaps ? <button type="button" aria-pressed={id === null} onClick={() => onTurn(null)} className="st-hand st-night-ink">Laps from before</button> : null}</div>
      <ol aria-label="Jobs" className="st-night-log">
        {JOBS.map((each) => {
          const done = isDone(shift.jobs[each.id]) ? shift.jobs[each.id] : null;
          return (
            <li key={each.id}>
              <button type="button" aria-pressed={each.id === id} onClick={() => onTurn(each.id)} className="st-hand">
                <span>{each.name}</span>
                <i>{done ? CARS[done.car].name.replace("The ", "") : ""}</i>
                <b>{done ? clockText(done.time) : <><span aria-hidden="true">–</span><span className="sr-only">Not done yet</span></>}</b>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** What's written in the book, and the keys on the desk's edge. When a page goes away with the focus on it, what's there now has it. */
function Book({ plan, place, turned, list, entry, job, onTurnBack, onAgain }) {
  const rootRef = useRef(null);
  const entryRef = useRef(null);
  const { as, words, go, all } = plan;
  const both = as !== "one";
  const at = place(words[both ? 1 : 0]);
  useLayoutEffect(() => {
    if (entryRef.current) entryRef.current.scrollTop = 0;
  }, [job]);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root.contains(document.activeElement)) return;
    (root.querySelector(turned && !both ? ".st-night-key" : '.st-night-log [aria-pressed="true"], .st-night-ink[aria-pressed="true"]') ?? root.querySelector("button"))?.focus({ preventScroll: true });
  }, [turned, both]);
  return (
    <div ref={rootRef} className="contents">
      {both || !turned ? <section aria-label="The jobs" className="st-night-paper" style={place(words[0])}>{list}</section> : null}
      {both || turned ? <section ref={entryRef} aria-label="The page you’re on" className="st-night-paper" style={at}>{entry}</section> : null}
      {all ? <div style={place(all)}><button type="button" onClick={onTurnBack} className="st-hand st-button st-night-key">All jobs</button></div> : null}
      {go ? <div style={place(go)}><button type="button" disabled={!job} onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onAgain} className="st-hand st-button st-night-key">{job?.done === false ? "Drive it" : plan.tight ? "Drive again" : "Drive it again"}</button></div> : null}
    </div>
  );
}

/**
 * Your times, in a logbook lying on the desk: the jobs on one page and the one you've picked on the other, and a page for
 * the laps against the clock from before there were jobs, which are kept but aren't added to. With no room for both, there's
 * one page at a time. `onAgain` is given the job to drive.
 */
export default function Times({ shift, drives, attempts, news, onBack, onAgain }) {
  const hasLaps = hasTime(drives) || attempts.length > 0;
  const [id, setId] = useState(() => (isDone(shift.jobs[shift.on]) ? shift.on : JOBS.find((job) => isDone(shift.jobs[job.id]))?.id ?? shift.on));
  const [laps, setLaps] = useState(hasLaps && doneCount(shift) === 0);
  const [turned, setTurned] = useState(false); // on a phone, whether you're on the second page
  const planOf = useCallback((w, h) => planTimes(w, h, turned), [turned]);
  const kept = shift.jobs[id];
  const turnTo = (next) => {
    setLaps(next === null);
    if (next) setId(next);
    setTurned(true);
  };
  const back = () => setTurned(false);
  return (
    <Room programId="night-drive" title="Night Drive" heading="Your times" goesTo="Night Shift" hour="lamp" planOf={planOf} draw={createDesk} says={`${doneCount(shift)} of ${JOBS.length} jobs done`} onStep={(plan) => plan.all && back} onClose={onBack}>
      {({ plan, place }) => (
        <Book
          key={plan.as}
          plan={plan}
          place={place}
          turned={turned}
          job={laps ? null : { id, done: isDone(kept) }}
          onTurnBack={back}
          onAgain={() => onAgain(id)}
          list={<>{news}<Jobs shift={shift} id={laps ? null : id} hasLaps={hasLaps} onTurn={turnTo} /></>}
          entry={laps ? <Before drives={drives} attempts={attempts} /> : <Page job={findJob(id)} kept={kept} />}
        />
      )}
    </Room>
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
    <>
      <div className="st-night-head"><h2>Laps from before</h2></div>
      <p>Your times round each road, from before there were jobs. They’re all kept.</p>
      <Choice label="Road" options={driven.map(({ id, name }) => [id, name])} value={road} onChange={(id) => { setRoad(id); setAll(false); }} />
      {times.length ? (
        <>
          <h3>Your best</h3>
          <ul className="st-night-kept">
            {times.map(({ car, weather, time }) => {
              const parts = bestParts(drives, road, car, weather);
              const together = parts?.reduce((sum, part) => sum + part, 0);
              return (
                <li key={`${car} ${weather}`}>
                  <p><b>{CARS[car].name}</b> {inWeather(weather)}</p>
                  <Parts road={road} times={parts} whole={time} />
                  {together < time ? <p>Your best parts together make {timeText(together)}.</p> : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      {lately.length ? (
        <>
          <h3>The last ones</h3>
          <ul className="st-night-reached">
            {lately.slice(0, all ? undefined : FIRST).map(({ car, weather, time, at, paused, best }, i) => (
              <li key={`${at} ${i}`}>
                <b>{timeText(time)}</b>
                <span>{CARS[car].name}<small>{inWeather(weather)}</small></span>
                <span>{dayText(at, now)}{paused || best ? <small>{paused ? "Paused, so not counted" : "A new best"}</small> : null}</span>
              </li>
            ))}
          </ul>
          {!all && lately.length > FIRST ? <button type="button" onClick={() => setAll(true)} className="st-hand st-night-ink">Show all {lately.length}</button> : null}
        </>
      ) : null}
    </>
  );
}
