import { useCallback, useMemo, useState } from "react";
import Held from "@/components/sparetime/clock/Held";
import Paper from "@/components/sparetime/clock/Paper";
import Shelf from "@/components/sparetime/clock/Shelf";
import SoundNote, { useSoundNote } from "@/components/sparetime/clock/SoundNote";
import Cut from "@/components/sparetime/home/Cut";
import { LONGEST_NAME, MOST, timerLeft } from "@/lib/clock-core";
import { exactly, formatHms, momentText, roughly } from "@/lib/clock-format";
import { drawSandglass } from "@/lib/clock-pieces";
import { fitShelves } from "@/lib/clock-room";
import { addMinute, pauseTimer, removeTimer, restartTimer, resumeTimer, startTimer, stopRinging } from "@/lib/clock-store";

const QUICK = [1, 3, 5, 10, 15, 30, 60];
const FIELDS = [["h", "Hours", 23], ["m", "Minutes", 59], ["s", "Seconds", 59]];
const shareOf = (timer, at) => { const left = timerLeft(timer, at); return Math.min(1, left / Math.max(timer.durationMs, left, 1)); };

function AnyLength({ onStart }) {
  const [name, setName] = useState("");
  const [parts, setParts] = useState({ h: "", m: "", s: "" });
  const [message, setMessage] = useState("");
  const submit = (event) => {
    event.preventDefault();
    const [h, m, s] = FIELDS.map(([id]) => Number(parts[id]));
    if (h > 23 || m > 59 || s > 59) return setMessage("Hours go up to 23. Minutes and seconds go up to 59.");
    const ms = (h * 3600 + m * 60 + s) * 1000;
    return ms ? onStart(ms, name) : setMessage("Type how long it should run.");
  };
  return (
    <form onSubmit={submit}>
      <div className="st-vera-three">
        {FIELDS.map(([id, label]) => <label key={id}><span>{label}</span><input type="text" inputMode="numeric" maxLength={2} placeholder="0" value={parts[id]} aria-invalid={message ? true : undefined} onChange={(event) => { setMessage(""); setParts({ ...parts, [id]: event.target.value.replace(/\D/g, "") }); }} className="st-vera-line" /></label>)}
      </div>
      <label><span>What for?</span><input type="text" maxLength={LONGEST_NAME} placeholder="If you like" value={name} onChange={(event) => setName(event.target.value)} className="st-vera-line" /></label>
      {message ? <p role="alert">{message}</p> : null}
      <div className="st-vera-keys"><button type="submit" className="st-hand st-button st-key-main">Turn it over</button></div>
      <SoundNote />
      <p>You can have several at once, and they carry on if you close Clock or refresh.</p>
    </form>
  );
}

/** Sandglasses. The ones running are first on the shelf, and the rest are waiting to be turned over. */
export default function TimerView({ clock, now, plan, place, part, quiet, held, onHold, paper, onPaper }) {
  const { timers, hour24 } = clock, full = timers.length >= MOST.timers;
  const nearest = [...timers].filter(({ status }) => status === "running").sort((a, b) => a.endAt - b.endAt)[0];
  const shown = timers.find(({ ringing }) => ringing) ?? (held === "new" ? timers.at(-1) : timers.find(({ id }) => id === held)) ?? nearest ?? timers.at(-1) ?? null;
  const sound = useSoundNote(timers.some(({ status }) => status === "running"));
  const doneAt = (timer) => timer.status === "done" || (timer.status === "running" && timerLeft(timer, now) === 0);
  const nameOf = (timer) => timer.name || exactly(timer.durationMs);
  const leftOf = (timer) => (doneAt(timer) ? "Done" : formatHms(Math.ceil(timerLeft(timer, now) / 1000)));
  const draw = useCallback((at, n) => drawSandglass(plan.held.w, plan.held.h, { left: shown ? shareOf(shown, at) : 0, running: shown?.status === "running", n: quiet ? 0 : n, part }), [plan, shown, quiet, part]);
  const start = (ms, name) => { startTimer(ms, name); onHold("new"); onPaper(null); };
  const done = shown ? doneAt(shown) : false, paused = shown?.status === "paused";
  const about = !shown ? "Turn one over to start it." : done ? `Finished at ${momentText(shown.endAt, hour24)}, ${new Date(shown.endAt).toDateString() === new Date(now).toDateString() ? "today" : `${roughly(now - shown.endAt)} ago`}` : paused ? "Paused" : `Finishes at ${momentText(shown.endAt, hour24)}`;
  const go = shown ? () => (done ? restartTimer : paused ? resumeTimer : pauseTimer)(shown.id) : null, act = done ? "Again" : paused ? "Carry on" : "Pause";
  const shelves = useMemo(() => fitShelves(plan, timers.length + (full ? 0 : QUICK.length)), [plan, timers.length, full]);
  // A small glass is only drawn again when a grain of it would have moved.
  const small = (left, running) => drawSandglass(shelves.item.w, shelves.item.h, { left: Math.round(left * 40) / 40, running, part });
  const items = [
    ...timers.map((timer) => ({ key: timer.id, name: leftOf(timer), line: nameOf(timer), says: `${nameOf(timer)}, ${doneAt(timer) ? "done" : `${leftOf(timer)} left`}`, on: timer === shown, draw: (at) => small(shareOf(timer, at || now), timer.status === "running"), onPress: () => onHold(timer.id) })),
    ...(full ? [] : QUICK.map((minutes) => ({ key: minutes, name: minutes === 60 ? "1 hour" : `${minutes} min`, line: "Turn over", says: `Start ${minutes === 60 ? "1 hour" : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`}`, draw: () => small(0, false), onPress: () => start(minutes * 60_000) }))),
  ];
  return (
    <>
      <Held guard={Boolean(shown?.ringing)} plan={plan} place={place} draw={draw} every={shown?.status === "running" ? (quiet ? 1000 : 120) : 0} onPress={go} label="The sandglass you’re holding" title={shown ? leftOf(shown) : "Nothing running"} says={shown ? nameOf(shown) : null} about={about}>
        {shown?.ringing ? (
          <>
            <button type="button" aria-label={`Stop ${nameOf(shown)}`} onClick={() => { stopRinging("timer", shown.id); onHold(shown.id); }} className="st-hand st-button st-key-main">Stop</button>
            <button type="button" onClick={() => { addMinute(shown.id); onHold(shown.id); }} className="st-hand st-button">1 more minute</button>
          </>
        ) : shown ? (
          <>
            <button type="button" aria-label={`${act === "Again" ? "Start" : act} ${nameOf(shown)}${act === "Again" ? " again" : ""}`} onClick={() => { go(); onHold(shown.id); }} className="st-hand st-button">{act}</button>
            {done ? null : <button type="button" aria-label={`Add a minute to ${nameOf(shown)}`} onClick={() => { addMinute(shown.id); onHold(shown.id); }} className="st-hand st-button">Add 1 min</button>}
            <button type="button" aria-label={`Remove ${nameOf(shown)}`} onClick={() => { removeTimer(shown.id); onHold(null); }} className="st-hand st-button">Remove</button>
          </>
        ) : null}
      </Held>
      {paper ? <Paper plan={plan} place={place} title="Any length" onClose={() => onPaper(null)}><AnyLength onStart={start} /></Paper> : (
        <Shelf plan={shelves} place={place} label="Sandglasses" now={now} items={items}>
          <p><Cut>{full ? `That’s ${MOST.timers}. Remove one to start another.` : sound || "They carry on if you close Clock."}</Cut></p>
          <button type="button" data-paper-key disabled={full} onClick={() => onPaper("length")} className="st-hand st-button">Any length</button>
        </Shelf>
      )}
    </>
  );
}
