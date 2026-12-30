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
    <section aria-label={title} className="st-leaf-earlier">
      <h3>{title}</h3>
      <ul>
        {notes.slice(0, shown).map((note) => (
          <li key={note.id}>
            <button type="button" onClick={() => onDay(note.day)} className="st-hand st-leaf-found">
              <small>{longDay(note.day)} · {howFar(note.day, today)}</small>
              <span className="line-clamp-3"><Marked text={note.text} words={words} /></span>
            </button>
          </li>
        ))}
      </ul>
      {notes.length > shown ? <button type="button" onClick={() => setShown(shown + STEP)} className="st-hand st-wall-word">Show more</button> : null}
    </section>
  );
}

/** Everything written, by day, or only what has the words looked for. */
export default function FindNotes({ notes, today, style, children, onDay, onClose }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus({ preventScroll: true }), []);
  const words = wordsOf(text);
  const { ahead, before } = findNotes(notes, words, today);
  const count = ahead.length + before.length;
  return (
    <section
      aria-labelledby="calendar-find"
      className="st-leaf-day st-leaf-find"
      data-over={children ? true : undefined}
      style={style}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      {children}
      <header>
        <h2><label id="calendar-find" htmlFor="calendar-find-text">Find a note</label></h2>
        <button type="button" onClick={onClose} className="st-hand st-wall-word">Back<span className="sr-only"> to the month</span></button>
        <input ref={inputRef} id="calendar-find-text" type="search" placeholder="A word in it" value={text} onChange={(event) => setText(event.target.value)} />
      </header>
      <div className="st-leaf-body">
      <p role="status">{count ? (words.length ? `${count.toLocaleString("en-US")} ${count === 1 ? "note has" : "notes have"} that.` : "Everything you’ve written.") : words.length ? "Nothing has that in it." : "Nothing is written yet."}</p>
      <Found key={`ahead ${text}`} title="From today on" notes={ahead} words={words} today={today} onDay={onDay} />
      <Found key={`before ${text}`} title="Before today" notes={before} words={words} today={today} onDay={onDay} />
      </div>
    </section>
  );
}
