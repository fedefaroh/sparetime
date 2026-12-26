import { useRef, useState } from "react";
import SoundNote from "@/components/sparetime/clock/SoundNote";
import { LONGEST_NAME, MOST, alarmDue, daysText } from "@/lib/clock-core";
import { clockText, momentText, roughly, weekdayDate } from "@/lib/clock-format";
import { removeAlarm, saveAlarm, switchAlarm } from "@/lib/clock-store";
import { WEEKDAYS } from "@/lib/calendar-grid";

const FIELD = "h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px]";
const NEW = { id: null, time: "07:00", name: "", days: [] };

function Alarm({ alarm, now, hour24, onChange }) {
  const { id, time, name, days, again, missed } = alarm;
  const on = alarm.on || again !== null;
  const spoken = clockText(...time.split(":").map(Number), hour24);
  const due = alarmDue(alarm);
  const about = again ? `Again at ${momentText(again, hour24)}` : due ? (due - now < 86_400_000 ? `In ${roughly(due - now)}` : `On ${weekdayDate(new Date(due))}`) : missed ? `Went by on ${weekdayDate(new Date(missed))}, while Sparetime wasn’t open` : "Off";
  return (
    <li className="space-y-2 border-b border-[var(--st-line)] py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-[1.5rem] font-semibold leading-tight tabular-nums">{spoken}</h4>
          <p className="break-words text-[15px]">{[name, daysText(days)].filter(Boolean).join(" · ")}</p>
          <p className="text-sm text-[var(--st-ink-soft)]">{about}</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={`${name || "Alarm"}, ${spoken}`} onClick={() => switchAlarm(id, !on)} className={`st-hand st-button shrink-0 ${on ? "st-on" : ""}`}>{on ? "On" : "Off"}</button>
      </div>
      <div className="flex gap-1">
        <button type="button" aria-label={`Change the ${spoken} alarm`} onClick={() => onChange(alarm)} className="st-hand st-button">Change</button>
        <button type="button" aria-label={`Remove the ${spoken} alarm`} onClick={() => removeAlarm(id)} className="st-hand st-button st-button-quiet min-h-11">Remove</button>
      </div>
    </li>
  );
}

export default function AlarmView({ clock, now }) {
  const [draft, setDraft] = useState(NEW);
  const timeRef = useRef(null);
  const editing = clock.alarms.some(({ id }) => id === draft.id);
  const full = !editing && clock.alarms.length >= MOST.alarms;
  const submit = (event) => {
    event.preventDefault();
    if (!draft.time) return;
    saveAlarm(editing ? draft.id : null, draft);
    setDraft(NEW);
  };
  const change = ({ id, time, name, days }) => {
    setDraft({ id, time, name, days });
    timeRef.current?.focus();
  };
  const press = (day) => setDraft({ ...draft, days: draft.days.includes(day) ? draft.days.filter((one) => one !== day) : [...draft.days, day].sort() });
  return (
    <div className="grid gap-7 window-wide:grid-cols-2">
      <section aria-labelledby="clock-alarms" className="space-y-2">
        <h3 id="clock-alarms" className="text-[1.125rem] font-semibold">Your alarms</h3>
        <p className="text-[15px] text-[var(--st-ink-soft)]">Alarms ring only while Sparetime is open in a tab and this device is awake. Don’t rely on one for anything you can’t miss.</p>
        <SoundNote sound={clock.sound} waiting={clock.alarms.some(({ on, again }) => on || again)} />
        <ul>{[...clock.alarms].sort((a, b) => a.time.localeCompare(b.time)).map((alarm) => <Alarm key={alarm.id} alarm={alarm} now={now} hour24={clock.hour24} onChange={change} />)}</ul>
      </section>
      <form onSubmit={submit} className="space-y-4">
        <h3 className="text-[1.125rem] font-semibold">{editing ? "Change this alarm" : "New alarm"}</h3>
        {full ? <p className="text-[15px]">That’s {MOST.alarms} alarms. Remove one to add another.</p> : (
          <>
            <label className="block text-[15px]">
              <span className="mb-1 block">Time</span>
              <input ref={timeRef} type="time" required value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} className={`${FIELD} tabular-nums`} />
            </label>
            <label className="block text-[15px]">
              <span className="mb-1 block">What for? <span className="text-[var(--st-ink-soft)]">(if you like)</span></span>
              <input type="text" maxLength={LONGEST_NAME} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={FIELD} />
            </label>
            <fieldset>
              <legend className="mb-1 text-[15px]">Repeat on</legend>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map(({ full: day, short }, index) => <button key={day} type="button" aria-label={day} aria-pressed={draft.days.includes(index)} onClick={() => press(index)} className={`st-hand st-button px-0 text-[13px] ${draft.days.includes(index) ? "st-on" : ""}`}>{short.slice(0, 2)}</button>)}
              </div>
              <p className="mt-1.5 text-sm text-[var(--st-ink-soft)]">{draft.days.length ? daysText(draft.days) : "No days chosen, so it rings once."}</p>
            </fieldset>
            <div className="flex gap-2">
              <button type="submit" className="st-hand st-button st-button-primary">{editing ? "Save" : "Set alarm"}</button>
              {editing ? <button type="button" onClick={() => setDraft(NEW)} className="st-hand st-button">Cancel</button> : null}
            </div>
          </>
        )}
      </form>
    </div>
  );
}
