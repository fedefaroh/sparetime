import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { howFar, longDay } from "@/lib/calendar-days";
import { LONGEST, earlierYears, newId, notesOn, putBack, removeNote, tidy, writeNote } from "@/lib/calendar-store";

/** One note on a day: a piece of paper as tall as what is on it. */
function DayNote({ note, number, isNew, autoFocus, onText, onRemove }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const field = ref.current;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight + 2}px`;
  }, [note.text]);
  useEffect(() => {
    if (autoFocus) ref.current.focus();
  }, [autoFocus]);
  return (
    <li>
      <textarea
        ref={ref}
        rows={isNew ? 3 : 1}
        maxLength={LONGEST}
        value={note.text}
        aria-label={isNew ? "A new note for this day" : `Note ${number}`}
        placeholder={isNew ? "Write something for this day" : undefined}
        onChange={(event) => onText(event.target.value)}
        className="block w-full cursor-text resize-none overflow-hidden border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 py-2.5 text-[16px] leading-relaxed"
      />
      {note.text ? <button type="button" aria-label={`Remove note ${number}`} onClick={onRemove} className="st-hand st-tap-row text-sm text-[var(--st-ink-soft)] underline underline-offset-4 hover:text-[var(--st-ink)]">Remove</button> : null}
    </li>
  );
}

/** A day and everything on it. It saves with every letter, so there is nothing to press. */
export default function DayNotes({ day, today, notes, saved, onDay, onWrite }) {
  const own = notesOn(notes, day);
  const [blank, setBlank] = useState(newId); // the empty sheet, until something is written on it
  const [asked, setAsked] = useState(false); // another sheet was asked for
  const [removed, setRemoved] = useState(null);
  const [failed, setFailed] = useState(false);
  const backRef = useRef(null);
  useEffect(() => backRef.current?.focus({ preventScroll: true }), [removed]);
  const earlier = earlierYears(notes, day);
  useEffect(() => tidy, []);

  const used = own.some(({ id }) => id === blank);
  const sheets = !used && (asked || !own.length) ? [...own, { id: blank, text: "" }] : own;
  const another = () => {
    setBlank(newId());
    setAsked(true);
    setRemoved(null);
  };
  const remove = (id) => {
    const note = removeNote(id);
    setFailed(!note);
    setRemoved(note);
    if (id === blank) setBlank(newId());
    setAsked(false);
  };
  const last = sheets.at(-1);
  return (
    <section aria-labelledby="calendar-day" className="space-y-4">
      <div>
        <h3 id="calendar-day" data-day={day} tabIndex={-1} className="outline-none text-[1.125rem] font-semibold leading-snug">{longDay(day)}</h3>
        <p className="text-sm text-[var(--st-ink-soft)]">{howFar(day, today)}</p>
      </div>
      {removed ? (
        <p role="status" className="flex items-center justify-between gap-3 border border-dashed border-[var(--st-border-strong)] px-3 py-1 text-[15px]">
          Removed.
          <button ref={backRef} type="button" onClick={() => { putBack(removed); setRemoved(null); document.getElementById("calendar-day")?.focus({ preventScroll: true }); }} className="st-hand st-button st-button-quiet">Put it back</button>
        </p>
      ) : null}
      {failed ? <p role="alert" className="text-[15px]">That couldn’t be saved, so nothing was removed.</p> : null}
      <ul className="space-y-3" onFocus={onWrite}>
        {sheets.map((note, index) => (
          <DayNote key={note.id} note={note} number={index + 1} isNew={!own.includes(note)} autoFocus={asked && note.id === blank} onText={(text) => { setRemoved(null); writeNote(note.id, day, text); }} onRemove={() => remove(note.id)} />
        ))}
      </ul>
      {own.length && last.text.trim() ? <button type="button" onClick={another} className="st-hand st-button">Add another</button> : null}
      {saved ? null : <p role="alert" className="text-[15px]">This can’t be saved on this device right now. It’s here until you close Sparetime.</p>}
      {earlier.length ? (
        <section aria-labelledby="calendar-earlier" className="space-y-2 border-t border-[var(--st-line)] pt-4">
          <h4 id="calendar-earlier" className="text-[15px] font-semibold">On this day</h4>
          <ul className="space-y-2">
            {earlier.map((note) => (
              <li key={note.id}>
                <button type="button" onClick={() => onDay(note.day)} className="st-hand block w-full rounded-[var(--st-radius)] border border-[var(--st-line)] px-3 py-2 text-left hover:bg-[var(--st-hover)]">
                  <span className="block text-sm text-[var(--st-ink-soft)]">{Number(note.day.slice(0, 4))} · {day === today ? howFar(note.day, day) : howFar(note.day, day).replace(" ago", " earlier")}</span>
                  <span className="line-clamp-3 block whitespace-pre-wrap break-words text-[15px]">{note.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
