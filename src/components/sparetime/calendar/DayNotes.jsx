import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Mark from "@/components/sparetime/calendar/Mark";
import { howFar, longDay, readDay } from "@/lib/calendar-days";
import { LONGEST, earlierYears, newId, notesOn, putBack, removeNote, tidy, writeNote } from "@/lib/calendar-store";
import { drawFigure } from "@/lib/calendar-room";

/** One note on a day: as many ruled lines as what is on it takes. */
function DayNote({ note, number, isNew, autoFocus, onText, onRemove }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const field = ref.current;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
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
        className="st-leaf-lines"
      />
      {note.text ? <button type="button" aria-label={`Remove note ${number}`} onClick={onRemove} className="st-hand st-wall-word">Remove</button> : null}
    </li>
  );
}

/** A day and everything on it. It saves with every letter, so there is nothing to press. */
export default function DayNotes({ day, today, notes, saved, large, scale, style, onDay, onWrite }) {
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
  const date = readDay(day), [weekday, ...rest] = longDay(day).split(", ");
  const figure = useCallback(() => drawFigure(date.day, large), [date.day, large]);
  return (
    <section aria-labelledby="calendar-day" className="st-leaf-day" style={style}>
      <header>
        <Mark draw={figure} scale={scale} />
        <h2 id="calendar-day" data-day={day} tabIndex={-1} aria-label={longDay(day)}>{weekday}<small>{rest.join(", ")}</small></h2>
        <p>{howFar(day, today)}</p>
      </header>
      <div className="st-leaf-body">
      {removed ? (
        <p role="status" className="st-leaf-row">
          Removed.
          <button ref={backRef} type="button" onClick={() => { putBack(removed); setRemoved(null); document.getElementById("calendar-day")?.focus({ preventScroll: true }); }} className="st-hand st-wall-word">Put it back</button>
        </p>
      ) : null}
      {failed ? <p role="alert">That couldn’t be saved, so nothing was removed.</p> : null}
      <ul onFocus={onWrite}>
        {sheets.map((note, index) => (
          <DayNote key={note.id} note={note} number={index + 1} isNew={!own.includes(note)} autoFocus={asked && note.id === blank} onText={(text) => { setRemoved(null); writeNote(note.id, day, text); }} onRemove={() => remove(note.id)} />
        ))}
      </ul>
      {own.length && last.text.trim() ? <button type="button" onClick={another} className="st-hand st-wall-word">Add another</button> : null}
      {saved ? null : <p role="alert">This can’t be saved on this device right now. It’s here until you close Sparetime.</p>}
      {earlier.length ? (
        <section aria-labelledby="calendar-earlier" className="st-leaf-earlier">
          <h3 id="calendar-earlier">On this day</h3>
          <ul>
            {earlier.map((note) => (
              <li key={note.id}>
                <button type="button" onClick={() => onDay(note.day)} className="st-hand st-leaf-found">
                  <small>{Number(note.day.slice(0, 4))} · {day === today ? howFar(note.day, day) : howFar(note.day, day).replace(" ago", " earlier")}</small>
                  <span className="line-clamp-3">{note.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
