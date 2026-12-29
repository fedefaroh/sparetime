import { useEffect, useRef } from "react";
import JobHill from "@/components/sparetime/nightdrive/JobHill";
import Picture from "@/components/sparetime/nightdrive/Picture";
import { CARS } from "@/lib/night-drive";
import { JOBS, callText, carFor, clockText, findJob, roadOf } from "@/lib/night-drive-jobs";
import { doneCount, isDone } from "@/lib/night-drive-shift";
import { skyName } from "@/lib/night-drive-sky";

const SET_OFF = 6; // metres on from the start, where the picture's taken

/** What's in the last column: your time, how it went, or how long there is. */
const wordOn = (job, kept) => (isDone(kept) ? clockText(kept.time) : kept ? (kept.late ? "Late" : "Not done") : clockText(job.allow * 1000));
const whereOf = (job) => roadOf(job).name.replace(/^The (.)/, (_, letter) => letter.toUpperCase());

/** The clip that holds the worksheet to its board. */
const Clip = () => (
  <svg className="st-night-clip" viewBox="0 0 48 13" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#0d0d0d" d="M18 0h12v3h5v3h9v7H4V6h9V3h5z" />
    <path fill="#b7b7b7" d="M19 1h10v3h5v3h9v5H5V7h9V4h5z" />
    <path fill="#e8e8e8" d="M19 1h10v1H19zM14 4h20v1H14zM5 7h38v1H5z" />
    <path fill="#6b6b6b" d="M5 11h38v1H5z" />
    <path fill="#0d0d0d" d="M22 3h4v3h-4z" />
  </svg>
);
const Tick = () => (
  <>
    <svg className="st-night-tick" viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges"><path d="M1 6h2v2H1zM3 8h2v2H3zM5 6h2v2H5zM7 4h2v2H7zM9 1h2v3H9z" fill="currentColor" /></svg>
    <span className="sr-only">Done.</span>
  </>
);

/**
 * Night Shift: the night's worksheet on its clipboard, and the job you've picked on a slip of its own. `picked` matters only where there's no room for
 * both, on a phone: it's whether you're looking at the job or the worksheet. `car` is the car you like, and `hasBest` whether your best drive of this job can come along.
 */
export default function NightShift({ shift, car: liked, picked, hasBest, hasTimes, news, onPick, onList, onCar, onBeside, onTimes, onBack, onDrive }) {
  const rootRef = useRef(null);
  const driveRef = useRef(null);
  const job = findJob(shift.on);
  const car = carFor(job, liked);
  const kept = shift.jobs[job.id];
  // Side by side, it's the job on the worksheet that has the focus. On a phone only one of the two is there.
  useEffect(() => {
    const line = rootRef.current?.querySelector('.st-night-jobs [aria-pressed="true"]');
    const target = [picked ? driveRef.current : line, line, driveRef.current].find((each) => each?.offsetParent);
    if (!rootRef.current?.contains(document.activeElement) || !document.activeElement.offsetParent) target?.focus({ preventScroll: true });
    // Whatever the page was scrolled to, a job opens at its top, and the worksheet at the job you had.
    if (line?.offsetParent) line.scrollIntoView({ block: "nearest" });
    else rootRef.current?.closest(".st-window-body")?.scrollTo(0, 0);
  }, [picked]);
  const times = hasTimes ? <button type="button" onClick={onTimes} className="st-hand st-button">Your times</button> : null;
  return (
    <section ref={rootRef} aria-label="Night Shift" className="st-night-ready mx-auto w-full max-w-[68rem]">
      {news}
      <div className={`st-night-shift ${picked ? "st-night-picked" : ""}`}>
        <div className="st-night-board">
          <Clip />
          <div className="st-night-paper">
            <div className="flex items-baseline justify-between gap-3 px-3.5 pb-1.5">
              <h2 className="font-display text-[1.375rem] leading-tight">Night Shift</h2>
              <p className="text-[15px] tabular-nums">{doneCount(shift)} of {JOBS.length} done</p>
            </div>
            <div aria-hidden="true" className="st-night-job-line st-night-heads"><span /><span>Job</span><span className="st-night-where">Where</span><span>Time</span></div>
            <ol aria-label="Jobs" className="st-night-jobs">
              {JOBS.map((each, i) => {
                const how = shift.jobs[each.id];
                return (
                  <li key={each.id}>
                    <button type="button" aria-pressed={each.id === job.id} onClick={() => onPick(each.id)} className="st-hand st-night-job-line">
                      <span className="tabular-nums">{isDone(how) ? <Tick /> : i + 1}</span>
                      <span className="min-w-0">{each.name}</span>
                      <span className="st-night-where text-sm">{whereOf(each)}</span>
                      <span className="tabular-nums">{wordOn(each, how)}{how ? null : <span className="sr-only"> allowed</span>}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <div className="st-night-job">
          <Picture car={car} road={job.road} at={job.from + SET_OFF} time={job.time} weather={job.weather} className="st-night-job-picture" />
          <div className="st-night-slip">
            <h3 className="font-display text-[1.375rem] leading-tight">{job.name}</h3>
            <p className="mt-0.5 text-base leading-snug">{job.brief}</p>
            <JobHill job={job} />
            <ol aria-label="Where you’re going" className="st-night-calls">
              {job.calls.map((call) => <li key={call.name}>{callText(call)}</li>)}
            </ol>
            <div className="st-night-facts">
              <p><span>Time allowed</span><b className="tabular-nums">{clockText(job.allow * 1000)}</b></p>
              <p><span>Sky</span><b>{skyName(job.time, job.weather)}</b></p>
              {job.cars.length > 1 ? (
                <label>
                  <span>Car</span>
                  <select value={car} onChange={(event) => onCar(event.target.value)} className="st-hand">
                    {job.cars.map((id) => <option key={id} value={id}>{CARS[id].name}</option>)}
                  </select>
                </label>
              ) : <p><span>Car</span><b>{CARS[car].name}</b></p>}
              {hasBest ? (
                <label className="st-hand st-night-beside">
                  <input type="checkbox" checked={shift.beside} onChange={(event) => onBeside(event.target.checked)} />
                  Your best beside you
                </label>
              ) : null}
            </div>
          </div>
          <div className="st-night-job-foot">
            <button type="button" onClick={onBack} className="st-hand st-button st-night-out">Back</button>
            <button type="button" onClick={onList} className="st-hand st-button st-night-to-list">All jobs</button>
            <span className="st-night-out">{times}</span>
            <button ref={driveRef} type="button" onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onDrive} aria-label={`Drive. ${job.name}${kept && !isDone(kept) ? ", again" : ""}`} className="st-hand st-button st-button-primary st-night-set-off">Drive</button>
          </div>
        </div>
        <div className="st-night-list-foot">
          <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
          {times}
        </div>
      </div>
    </section>
  );
}
