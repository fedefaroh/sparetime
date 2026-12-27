import { useEffect, useRef } from "react";
import JobHill from "@/components/sparetime/nightdrive/JobHill";
import Picture from "@/components/sparetime/nightdrive/Picture";
import { CARS } from "@/lib/night-drive";
import { JOBS, callText, carFor, clockText, findJob, isStop, roadOf } from "@/lib/night-drive-jobs";
import { isDone } from "@/lib/night-drive-shift";
import { skyName } from "@/lib/night-drive-sky";

const SET_OFF = 6; // metres on from the start, where the picture's taken

/** What it says at the end of a job's line: how it went, or where it is. */
const wordOn = (job, kept) => (isDone(kept) ? `Done, ${clockText(kept.time)}` : kept ? (kept.late ? "Late" : "Not done") : roadOf(job).name);
const Dot = ({ call, ...rest }) => <span aria-hidden="true" className={`st-night-dot ${isStop(call) ? "st-night-dot-stop" : ""}`} {...rest} />;

function Cell({ label, children }) {
  return (
    <div className="st-night-cell min-w-0 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-3.5 py-1.5">
      <p className="text-sm text-[var(--st-ink-soft)]">{label}</p>
      <p className="text-base font-semibold tabular-nums">{children}</p>
    </div>
  );
}

/**
 * Night Shift: the twelve jobs, and the one you've picked. `picked` matters only where there's no room for both, on a phone: it's whether you're
 * looking at the job or the list. `car` is the car you like, and `hasBest` whether your best drive of this job can come along.
 */
export default function NightShift({ shift, car: liked, picked, hasBest, hasTimes, news, onPick, onList, onCar, onBeside, onTimes, onBack, onDrive }) {
  const rootRef = useRef(null);
  const driveRef = useRef(null);
  const job = findJob(shift.on);
  const car = carFor(job, liked);
  const kept = shift.jobs[job.id];
  // Side by side, it's the job in the list that has the focus. On a phone only one of the two is there.
  useEffect(() => {
    const line = rootRef.current?.querySelector('.st-night-jobs [aria-pressed="true"]');
    const target = [picked ? driveRef.current : line, line, driveRef.current].find((each) => each?.offsetParent);
    if (!rootRef.current?.contains(document.activeElement) || !document.activeElement.offsetParent) target?.focus({ preventScroll: true });
  }, [picked]);
  return (
    <section ref={rootRef} aria-label="Night Shift" className="st-night-ready mx-auto w-full max-w-[68rem]">
      <div className={`st-night-shift ${picked ? "st-night-picked" : ""}`}>
        <div className="st-night-ready-top">
          <button type="button" onClick={onBack} className="st-hand st-button st-night-out justify-self-start">Back</button>
          <button type="button" onClick={onList} className="st-hand st-button st-night-to-list justify-self-start">All jobs</button>
          <h2 className="min-w-0 text-center text-[15px] font-semibold">Night Shift</h2>
          <div className="flex min-w-0 items-center justify-end">{hasTimes ? <button type="button" onClick={onTimes} className="st-hand st-button">Your times</button> : null}</div>
        </div>
        {news}
        <div className="st-night-board">
          <ol aria-label="Jobs" className="st-night-jobs overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)]">
            {JOBS.map((each) => (
              <li key={each.id}>
                <button type="button" aria-pressed={each.id === job.id} onClick={() => onPick(each.id)} className="st-hand flex h-full w-full items-center justify-between gap-2.5 px-3.5 text-left">
                  <span className="min-w-0 text-base">{each.name}</span>
                  <span className={`shrink-0 text-sm tabular-nums ${shift.jobs[each.id] ? "" : "text-[var(--st-ink-soft)]"}`}>{wordOn(each, shift.jobs[each.id])}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="st-night-sheet">
            <Picture car={car} road={job.road} at={job.from + SET_OFF} time={job.time} weather={job.weather} className="st-night-job-picture" />
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <h3 className="font-display text-[1.5rem] leading-tight">{job.name}</h3>
                <p className="mt-0.5 text-base">{job.brief}</p>
              </div>
              {hasBest ? <button type="button" aria-pressed={shift.beside} onClick={() => onBeside(!shift.beside)} className={`st-hand st-button ${shift.beside ? "st-on" : ""}`}>Your best beside you</button> : null}
            </div>
            <div>
              <JobHill job={job} Dot={Dot} />
              <ol aria-label="Where you’re going" className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                {job.calls.map((call) => <li key={call.name} className="flex items-center gap-1.5"><Dot call={call} />{callText(call)}</li>)}
              </ol>
            </div>
            <div className="st-night-job-cells">
              <Cell label="Time allowed">{clockText(job.allow * 1000)}</Cell>
              {job.cars.length > 1 ? (
                <div role="group" aria-label="Car" className="st-night-job-cars flex flex-wrap items-center gap-1.5 rounded-[var(--st-radius)] border border-[var(--st-line)] p-1.5">
                  {job.cars.map((id) => <button key={id} type="button" aria-pressed={id === car} onClick={() => onCar(id)} className={`st-hand st-button ${id === car ? "st-on" : ""}`}>{CARS[id].name.replace("The ", "")}</button>)}
                </div>
              ) : <Cell label="Car">{CARS[car].name}</Cell>}
              <Cell label="Sky">{skyName(job.time, job.weather)}</Cell>
              <button ref={driveRef} type="button" onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onDrive} aria-label={`Drive. ${job.name}${kept && !isDone(kept) ? ", again" : ""}`} className="st-hand st-button st-button-primary st-night-go text-[17px]">Drive</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
