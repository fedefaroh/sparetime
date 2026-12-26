import { useEffect, useRef, useState } from "react";
import Marked from "@/components/sparetime/bulletin/Marked";
import { wordsOf } from "@/lib/bulletin";
import { howFar, longDay } from "@/lib/calendar-days";
import { findNotes } from "@/lib/calendar-store";

const STEP = 50;

function Found({ title, notes, words, today, onDay }) {
  const [shown, setShown] = useState(STEP);
  if (!notes.length) return null;
  return (
    <section aria-label={title} className="space-y-2">
      <h4 className="text-[15px] font-semibold">{title}</h4>
      <ul className="space-y-2">
        {notes.slice(0, shown).map((note) => (
          <li key={note.id}>
            <button type="button" onClick={() => onDay(note.day)} className="st-hand block w-full rounded-[var(--st-radius)] border border-[var(--st-line)] px-3 py-2 text-left hover:bg-[var(--st-hover)]">
              <span className="block text-sm text-[var(--st-ink-soft)]">{longDay(note.day)} · {howFar(note.day, today)}</span>
              <span className="line-clamp-3 block whitespace-pre-wrap break-words text-[15px]"><Marked text={note.text} words={words} /></span>
            </button>
          </li>
        ))}
      </ul>
      {notes.length > shown ? <button type="button" onClick={() => setShown(shown + STEP)} className="st-hand st-button">Show more</button> : null}
    </section>
  );
}

/** Everything written, by day, or only what has the words looked for. */
export default function FindNotes({ notes, today, onDay, onClose }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus({ preventScroll: true }), []);
  const words = wordsOf(text);
  const { ahead, before } = findNotes(notes, words, today);
  const count = ahead.length + before.length;
  return (
    <section
      aria-labelledby="calendar-find"
      className="mx-auto max-w-[34rem] space-y-4"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <button type="button" onClick={onClose} className="st-hand st-button st-button-quiet -ml-3">← Back to the month</button>
      <div className="space-y-1.5">
        <label id="calendar-find" htmlFor="calendar-find-text" className="block text-[1.125rem] font-semibold">Find a note</label>
        <input ref={inputRef} id="calendar-find-text" type="search" value={text} onChange={(event) => setText(event.target.value)} className="h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px]" />
      </div>
      <p role="status" className="text-[15px] text-[var(--st-ink-soft)]">{count ? (words.length ? `${count.toLocaleString("en-US")} ${count === 1 ? "note has" : "notes have"} that.` : "Everything you’ve written.") : words.length ? "Nothing has that in it." : "Nothing is written yet."}</p>
      <Found key={`ahead ${text}`} title="From today on" notes={ahead} words={words} today={today} onDay={onDay} />
      <Found key={`before ${text}`} title="Before today" notes={before} words={words} today={today} onDay={onDay} />
    </section>
  );
}
