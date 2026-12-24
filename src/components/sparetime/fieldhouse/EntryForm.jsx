import { useState } from "react";
import { ACTIVITY_LIMIT, NOTE_LIMIT, cleanActivity, readMinutes } from "@/lib/fieldhouse-store";
import { dayDate, dayKey } from "@/lib/journal-store";

const FIELD = "mt-1 block min-h-[var(--st-touch)] w-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base text-[var(--st-ink)]";
const NOT_SAVED = "That could not be saved on this device, so nothing was changed.";

/** Adds a workout or game, or edits one. It closes only once the change is saved. */
export default function EntryForm({ entry, activities, onSave, onCancel, onDelete }) {
  const today = dayKey(new Date());
  const [activity, setActivity] = useState(entry?.activity ?? "");
  const [day, setDay] = useState(entry?.day ?? today);
  const [length, setLength] = useState(entry?.minutes ? String(entry.minutes) : "");
  const [note, setNote] = useState(entry?.note ?? "");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const minutes = readMinutes(length);
    if (!cleanActivity(activity)) setError("Say what you did first.");
    else if (!dayDate(day) || (day > today && day !== entry?.day)) setError("Choose today or an earlier date.");
    else if (minutes === undefined) setError("Enter the length in whole minutes, up to 1440, or leave it empty.");
    else setError(onSave({ id: entry?.id, day, activity, minutes, note }) ? "" : NOT_SAVED);
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto max-w-[34rem] space-y-5">
      <h3 className="font-display text-[1.4rem] leading-tight">{entry ? "Edit entry" : "Add entry"}</h3>
      <label className="block text-[15px]">
        Activity
        <input type="text" list="fieldhouse-activities" value={activity} autoFocus maxLength={ACTIVITY_LIMIT} autoComplete="off" placeholder="Running, basketball, yoga…" onChange={(event) => setActivity(event.target.value)} className={FIELD} />
        <datalist id="fieldhouse-activities">{activities.map((name) => <option key={name} value={name} />)}</datalist>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0 text-[15px]">
          Date
          <input type="date" value={day} max={today} onChange={(event) => setDay(event.target.value)} className={FIELD} />
        </label>
        <label className="block min-w-0 text-[15px]">
          Minutes (optional)
          <input type="text" inputMode="numeric" value={length} maxLength={4} autoComplete="off" placeholder="45" onChange={(event) => setLength(event.target.value)} className={FIELD} />
        </label>
      </div>
      <label className="block text-[15px]">
        Note (optional)
        <textarea value={note} rows={4} maxLength={NOTE_LIMIT} placeholder="Score, distance, how it felt…" onChange={(event) => setNote(event.target.value)} className={`${FIELD} resize-y py-2 leading-relaxed`} />
      </label>
      {error ? <p role="alert" className="text-[15px]">{error}</p> : null}
      {confirming ? (
        <div role="alertdialog" aria-label="Confirm delete" className="space-y-3 border-t border-[var(--st-line)] pt-4">
          <p className="text-[15px]">Delete this {entry.activity} entry? This can&apos;t be undone.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setConfirming(false); if (!onDelete()) setError(NOT_SAVED); }} className="st-hand st-button">Delete</button>
            <button type="button" autoFocus onClick={() => setConfirming(false)} className="st-hand st-button">Keep it</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
          <button type="submit" className="st-hand st-button st-button-primary">Save</button>
          <button type="button" onClick={onCancel} className="st-hand st-button">Cancel</button>
          {entry ? <button type="button" onClick={() => { setError(""); setConfirming(true); }} className="st-hand st-button ml-auto">Delete</button> : null}
        </div>
      )}
    </form>
  );
}
