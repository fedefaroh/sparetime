import { useCallback, useMemo, useState } from "react";
import Held from "@/components/sparetime/clock/Held";
import Paper from "@/components/sparetime/clock/Paper";
import Shelf from "@/components/sparetime/clock/Shelf";
import SoundNote, { useSoundNote } from "@/components/sparetime/clock/SoundNote";
import Cut from "@/components/sparetime/home/Cut";
import { WEEKDAYS } from "@/lib/calendar-grid";
import { LONGEST_NAME, MOST, alarmDue, daysText } from "@/lib/clock-core";
import { clockText, momentText, roughly, weekdayDate } from "@/lib/clock-format";
import { drawAlarmClock } from "@/lib/clock-pieces";
import { fitShelves } from "@/lib/clock-room";
import { removeAlarm, ringAgain, saveAlarm, stopRinging, switchAlarm } from "@/lib/clock-store";

const NEW = { id: null, time: "07:00", name: "", days: [] };
const minutesOf = (time) => (time ? time.split(":").map(Number).reduce((h, m) => h * 60 + m) : null);
const isOn = ({ on, again }) => on || again !== null;

/** Setting one. The clock beside it turns its third hand to whatever is chosen. */
function SetAlarm({ draft, onDraft, onDone }) {
  const press = (day) => onDraft({ ...draft, days: draft.days.includes(day) ? draft.days.filter((one) => one !== day) : [...draft.days, day].sort() });
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (!draft.time) return; saveAlarm(draft.id, draft); onDone(draft.id ?? "new"); }}>
      <div className="st-vera-two">
        <label><span>Time</span><input type="time" required value={draft.time} onChange={(event) => onDraft({ ...draft, time: event.target.value })} className="st-vera-line" /></label>
        <label><span>What for?</span><input type="text" maxLength={LONGEST_NAME} placeholder="If you like" value={draft.name} onChange={(event) => onDraft({ ...draft, name: event.target.value })} className="st-vera-line" /></label>
      </div>
      <fieldset>
        <legend>Repeat on <small>{draft.days.length ? daysText(draft.days) : "No days, so it rings once"}</small></legend>
        <div className="st-vera-days">{WEEKDAYS.map(({ full, short }, index) => <button key={full} type="button" aria-label={full} aria-pressed={draft.days.includes(index)} onClick={() => press(index)} className="st-hand">{short.slice(0, 2)}</button>)}</div>
      </fieldset>
      <div className="st-vera-keys">
        <button type="submit" className="st-hand st-button st-key-main">{draft.id ? "Save" : "Set it"}</button>
        {draft.id ? <button type="button" onClick={() => { removeAlarm(draft.id); onDone(null); }} className="st-hand st-button">Remove</button> : null}
      </div>
      <SoundNote />
      <p>Alarms ring only while Sparetime is open in a tab and this device is awake. Don’t rely on one for anything you can’t miss.</p>
    </form>
  );
}

export default function AlarmView({ clock, now, plan, place, quiet, held, onHold, paper, onPaper }) {
  const [draft, setDraft] = useState(NEW);
  const { alarms, hour24 } = clock;
  const next = [...alarms].filter((alarm) => alarmDue(alarm) !== null).sort((a, b) => alarmDue(a) - alarmDue(b))[0];
  const shown = alarms.find(({ ringing }) => ringing) ?? (held === "new" ? alarms.at(-1) : alarms.find(({ id }) => id === held)) ?? next ?? alarms[0] ?? null;
  const sound = useSoundNote(alarms.some(isOn));
  const said = ({ time }) => clockText(...time.split(":").map(Number), hour24);
  const about = (alarm) => {
    const due = alarmDue(alarm);
    if (alarm.ringing) return "Ringing now";
    if (alarm.again) return `Again at ${momentText(alarm.again, hour24)}`;
    if (due) return `${daysText(alarm.days)} · ${due - now < 86_400_000 ? `in ${roughly(due - now)}` : `next on ${weekdayDate(new Date(due))}`}`;
    return alarm.missed ? `Went by on ${weekdayDate(new Date(alarm.missed))}, while Sparetime wasn’t open` : `${daysText(alarm.days)} · off`;
  };
  const set = paper ? minutesOf(draft.time) : shown ? minutesOf(shown.time) : null, ringing = Boolean(shown?.ringing);
  const draw = useCallback((at, n) => {
    const date = new Date(at), second = date.getSeconds();
    return drawAlarmClock(plan.held.w, plan.held.h, { minutes: date.getHours() * 60 + date.getMinutes() + second / 60, second, set, ring: ringing && !quiet ? 1 + (n % 2) : 0 });
  }, [plan, set, ringing, quiet]);
  const shelves = useMemo(() => fitShelves(plan, alarms.length), [plan, alarms.length]);
  const items = useMemo(() => [...alarms].sort((a, b) => a.time.localeCompare(b.time)).map((alarm) => ({ alarm, draw: () => drawAlarmClock(shelves.item.w, shelves.item.h, { minutes: minutesOf(alarm.time), dark: !isOn(alarm) }) })), [alarms, shelves]);
  const open = (alarm) => { setDraft(alarm); onPaper("alarm"); };
  const on = shown ? isOn(shown) : false;
  return (
    <>
      <Held guard={ringing} plan={plan} place={place} draw={draw} every={ringing && !quiet ? 90 : 500} label="The alarm you’re holding" title={paper ? (draft.time ? said(draft) : "What time?") : shown ? said(shown) : "No alarms"} says={(paper ? draft : shown)?.name || null} about={paper ? daysText(draft.days) : shown ? about(shown) : "Nothing here is set to ring."}>
        {paper ? <p className="st-vera-hint"><Cut>The arrow on the clock is where it will ring.</Cut></p> : shown?.ringing ? (
          <>
            <button type="button" aria-label={`Stop ${shown.name || "the alarm"}`} onClick={() => { stopRinging("alarm", shown.id); onHold(shown.id); }} className="st-hand st-button st-key-main">Stop</button>
            <button type="button" onClick={() => { ringAgain(shown.id); onHold(shown.id); }} className="st-hand st-button">10 more minutes</button>
          </>
        ) : shown ? (
          <>
            <button type="button" role="switch" aria-checked={on} aria-label={`${shown.name || "Alarm"}, ${said(shown)}`} onClick={() => { switchAlarm(shown.id, !on); onHold(shown.id); }} className={`st-hand st-button ${on ? "st-on" : ""}`}>{on ? "On" : "Off"}</button>
            <button type="button" aria-label={`Change the ${said(shown)} alarm`} onClick={() => open({ id: shown.id, time: shown.time, name: shown.name, days: shown.days })} className="st-hand st-button">Change</button>
          </>
        ) : null}
      </Held>
      {paper ? (
        <Paper plan={plan} place={place} title={draft.id ? "Change this alarm" : "New alarm"} onClose={() => onPaper(null)}><SetAlarm draft={draft} onDraft={setDraft} onDone={(id) => { onHold(id); onPaper(null); }} /></Paper>
      ) : (
        <Shelf plan={shelves} place={place} label="Your alarms" items={items.map(({ alarm, draw: art }) => ({ key: alarm.id, name: said(alarm), line: alarm.name || daysText(alarm.days), says: `${said(alarm)}, ${[alarm.name, daysText(alarm.days), isOn(alarm) ? "on" : "off"].filter(Boolean).join(", ")}`, on: alarm === shown, draw: art, onPress: () => onHold(alarm.id) }))}>
          <p><Cut>{alarms.length >= MOST.alarms ? `That’s ${MOST.alarms}. Remove one to add another.` : sound || "They ring while Sparetime is open and awake."}</Cut></p>
          <button type="button" data-paper-key disabled={alarms.length >= MOST.alarms} onClick={() => open(NEW)} className="st-hand st-button">New alarm</button>
        </Shelf>
      )}
    </>
  );
}
