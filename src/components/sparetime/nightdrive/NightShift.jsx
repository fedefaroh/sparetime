import { useState } from "react";
import { CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import JobHill from "@/components/sparetime/nightdrive/JobHill";
import Ready from "@/components/sparetime/nightdrive/Ready";
import Switch from "@/components/sparetime/settings/Choice";
import { CARS } from "@/lib/night-drive";
import { JOBS, callText, carFor, clockText, findJob, roadOf } from "@/lib/night-drive-jobs";
import { doneCount, isDone } from "@/lib/night-drive-shift";
import { skyName } from "@/lib/night-drive-sky";

const SET_OFF = 6; // metres on from the start, where the picture's taken

/** What's under its name: your time, how it went, or how long there is. */
const wordOn = (job, kept) => (isDone(kept) ? clockText(kept.time) : kept ? (kept.late ? "Late" : "Not done") : clockText(job.allow * 1000));
const whereOf = (job) => roadOf(job).name.replace(/^The (.)/, (_, letter) => letter.toUpperCase());

/** The twelve in order, a pair for each road: { where, jobs }. */
const ROUNDS = JOBS.reduce((rounds, job) => {
  const where = whereOf(job);
  if (rounds.at(-1)?.where === where) rounds.at(-1).jobs.push(job);
  else rounds.push({ where, jobs: [job] });
  return rounds;
}, []);

const Tick = () => (
  <>
    <svg className="st-night-tick" viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges"><path d="M1 6h2v2H1zM3 8h2v2H3zM5 6h2v2H5zM7 4h2v2H7zM9 1h2v3H9z" fill="currentColor" /></svg>
    <span className="sr-only">Done.</span>
  </>
);

/**
 * Night Shift: getting ready for a job. The drawer opens on the night's twelve jobs, unless one's just been `picked`, and
 * then on that one. `car` is the car you like, `hasBest` whether your best drive of this job can come along, and `hasTimes`
 * whether the logbook has anything in it.
 */
export default function NightShift({ shift, car: liked, picked, hasBest, hasTimes, news, onPick, onCar, onBeside, onTimes, onBack, onDrive }) {
  const [open, setOpen] = useState(picked ? null : "job");
  const [first, setFirst] = useState(!picked); // still in the drawer it opened with, so the way back leaves
  const job = findJob(shift.on);
  const car = carFor(job, liked);
  const kept = shift.jobs[job.id];
  const turnTo = (next) => {
    setFirst(false);
    setOpen(next);
  };
  const sky = skyName(job.time, job.weather);
  const cells = [
    ["job", "The job", job.name, `${whereOf(job)}. ${sky}`, "Job"],
    ["car", "Car", CARS[car].name, job.cars.length > 1 ? CARS[car].kind : "The one for this job"],
    ["times", "Times", hasTimes ? "Your logbook" : "Nothing yet", hasTimes ? "Every time you’ve kept" : "Finish a job and it’s written down", null, hasTimes ? onTimes : null],
  ];
  return (
    <Ready
      id="job"
      title="Night Shift"
      says={`${doneCount(shift)} of ${JOBS.length} jobs done`}
      picture={{ car, road: job.road, at: job.from + SET_OFF, time: job.time, weather: job.weather, faced: open === "car" }}
      set={{ car, road: job.road, time: job.time, weather: job.weather }}
      cells={cells}
      open={open}
      stays={first}
      onOpen={turnTo}
      news={news}
      last={(
        <>
          <p>{job.brief}</p>
          <JobHill job={job} />
          <ol aria-label="Where you’re going" className="st-night-calls">
            {job.calls.map((call) => <li key={call.name}>{callText(call)}</li>)}
          </ol>
          <p>You have <b className="tabular-nums">{clockText(job.allow * 1000)}</b> to get there.{isDone(kept) ? <> Your best is <b className="tabular-nums">{clockText(kept.time)}</b>.</> : kept ? " You haven’t done it yet." : ""}</p>
          {hasBest ? <Switch label="Your best beside you" checked={shift.beside} onChange={(event) => onBeside(event.target.checked)} /> : null}
        </>
      )}
      onBack={onBack}
      onDrive={onDrive}
    >
      {open === "job" ? (
        <ol aria-label="Jobs" className="st-night-jobs">
          {ROUNDS.map(({ where, jobs }) => (
            <li key={where}>
              <h3>{where}</h3>
              <ol>
                {jobs.map((each) => {
                  const how = shift.jobs[each.id];
                  return (
                    <li key={each.id}>
                      <button type="button" aria-pressed={each.id === job.id} onClick={() => { onPick(each.id); turnTo(null); }} className="st-hand">
                        <span className="tabular-nums">{isDone(how) ? <Tick /> : JOBS.indexOf(each) + 1}</span>
                        <b>{each.name}</b>
                        <i className="tabular-nums">{wordOn(each, how)}{how ? null : <span className="sr-only"> allowed</span>}</i>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      ) : open === "times" ? (
        <>
          <h2>Nothing yet.</h2>
          <p>Finish a job in time and your time for it goes in the logbook, with your best kept at the top.</p>
        </>
      ) : (
        <>
          <CarGrid label="Cars for this job" cars={job.cars.map((id) => CARS[id])} value={car} onChange={onCar} />
          <p aria-live="polite"><b>{CARS[car].name}.</b> {CARS[car].kind}.{job.cars.length > 1 ? "" : " It’s the only one for this job."}</p>
        </>
      )}
    </Ready>
  );
}
