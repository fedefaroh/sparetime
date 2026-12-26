import { useState } from "react";
import SoundNote from "@/components/sparetime/clock/SoundNote";
import { LONGEST_NAME, MOST, timerLeft } from "@/lib/clock-core";
import { exactly, formatHms, momentText, roughly } from "@/lib/clock-format";
import { addMinute, pauseTimer, removeTimer, restartTimer, resumeTimer, startTimer } from "@/lib/clock-store";

const QUICK = [1, 3, 5, 10, 15, 30, 60];
const FIELDS = [["h", "Hours", 23], ["m", "Minutes", 59], ["s", "Seconds", 59]];
const FIELD = "h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px]";

function Timer({ timer, now, hour24 }) {
  const { id, name, durationMs, status, endAt } = timer;
  const left = timerLeft(timer, now);
  const done = status === "done" || (status === "running" && left === 0);
  const title = name || exactly(durationMs);
  const filled = done ? 24 : Math.min(24, Math.round((1 - left / Math.max(durationMs, left)) * 24));
  return (
    <li className="space-y-2 border-b border-[var(--st-line)] py-3">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="min-w-0 break-words text-[15px] font-semibold">{title}</h4>
        <span className="shrink-0 text-[1.5rem] font-semibold leading-none tabular-nums">{done ? "Done" : formatHms(Math.ceil(left / 1000))}</span>
      </div>
      <div aria-hidden="true" className="flex gap-[3px]">
        {Array.from({ length: 24 }, (_, index) => <span key={index} className={`h-1.5 flex-1 ${index < filled ? "bg-[var(--st-ink)]" : "bg-[var(--st-line)]"}`} />)}
      </div>
      <p className="text-sm text-[var(--st-ink-soft)]">{done ? `Finished at ${momentText(endAt, hour24)}, ${new Date(endAt).toDateString() === new Date(now).toDateString() ? "today" : `${roughly(now - endAt)} ago`}` : status === "paused" ? "Paused" : `Finishes at ${momentText(endAt, hour24)}`}</p>
      <div className="flex flex-wrap gap-2">
        {done ? <button type="button" aria-label={`Start ${title} again`} onClick={() => restartTimer(id)} className="st-hand st-button">Start again</button> : (
          <>
            <button type="button" aria-label={`${status === "paused" ? "Carry on" : "Pause"} ${title}`} onClick={() => (status === "paused" ? resumeTimer : pauseTimer)(id)} className="st-hand st-button">{status === "paused" ? "Carry on" : "Pause"}</button>
            <button type="button" aria-label={`Add a minute to ${title}`} onClick={() => addMinute(id)} className="st-hand st-button">+1 minute</button>
          </>
        )}
        <button type="button" aria-label={`Remove ${title}`} onClick={() => removeTimer(id)} className="st-hand st-button st-button-quiet min-h-11">Remove</button>
      </div>
    </li>
  );
}

export default function TimerView({ clock, now }) {
  const [name, setName] = useState("");
  const [parts, setParts] = useState({ h: "", m: "", s: "" });
  const [message, setMessage] = useState("");
  const full = clock.timers.length >= MOST.timers;
  const start = (ms) => {
    startTimer(ms, name);
    setName("");
    setParts({ h: "", m: "", s: "" });
    setMessage("");
  };
  const submit = (event) => {
    event.preventDefault();
    const [h, m, s] = FIELDS.map(([id]) => Number(parts[id]));
    if (h > 23 || m > 59 || s > 59) return setMessage("Hours go up to 23. Minutes and seconds go up to 59.");
    const ms = (h * 3600 + m * 60 + s) * 1000;
    return ms ? start(ms) : setMessage("Type how long it should run.");
  };
  return (
    <div className="grid gap-7 window-wide:grid-cols-2">
      <section aria-labelledby="clock-timers" className="space-y-2">
        <h3 id="clock-timers" className="text-[1.125rem] font-semibold">Your timers</h3>
        <SoundNote sound={clock.sound} waiting={clock.timers.some(({ status }) => status === "running")} />
        {clock.timers.length ? <ul>{clock.timers.map((timer) => <Timer key={timer.id} timer={timer} now={now} hour24={clock.hour24} />)}</ul> : <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing is running. You can have several at once, and they carry on if you close Clock or refresh.</p>}
      </section>
      <form onSubmit={submit} className="space-y-4">
        <h3 className="text-[1.125rem] font-semibold">New timer</h3>
        {full ? <p className="text-[15px]">That’s {MOST.timers} timers. Remove one to start another.</p> : (
          <>
            <label className="block text-[15px]">
              <span className="mb-1 block">What for? <span className="text-[var(--st-ink-soft)]">(if you like)</span></span>
              <input type="text" maxLength={LONGEST_NAME} value={name} onChange={(event) => setName(event.target.value)} className={FIELD} />
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FIELDS.map(([id, label]) => (
                <label key={id} className="block text-[15px]">
                  <span className="mb-1 block">{label}</span>
                  <input type="text" inputMode="numeric" maxLength={2} placeholder="0" value={parts[id]} aria-invalid={message ? true : undefined} onChange={(event) => { setMessage(""); setParts({ ...parts, [id]: event.target.value.replace(/\D/g, "") }); }} className={`${FIELD} text-center tabular-nums`} />
                </label>
              ))}
            </div>
            {message ? <p role="alert" className="text-[15px]">{message}</p> : null}
            <button type="submit" className="st-hand st-button st-button-primary">Start</button>
            <div role="group" aria-label="Start one straight away" className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
              {QUICK.map((minutes) => <button key={minutes} type="button" onClick={() => start(minutes * 60_000)} className="st-hand st-button">{minutes === 60 ? "1 hour" : `${minutes} min`}</button>)}
            </div>
          </>
        )}
      </form>
    </div>
  );
}
