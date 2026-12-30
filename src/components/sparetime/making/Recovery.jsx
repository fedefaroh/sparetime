import { useCallback, useContext, useState } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { drawPage } from "@/lib/calendar-room";
import { downloadText } from "@/lib/notes-export";

/** A sheet for when what's saved can't be read: nothing is changed until the person says. `noun` is a drawing or a pattern. */
export default function Recovery({ noun, raw, style, onRetry, onNew }) {
  const [message, setMessage] = useState("");
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawPage(w, h, part), [part]);
  return (
    <section aria-label={`Your saved ${noun} can’t be opened`} className="st-vera-paper" style={style}>
      <Drawn draw={draw} />
      <header><h2>Your {noun} can’t be opened</h2></header>
      <div className="st-vera-writing st-making-trouble">
        <p>What’s saved here looks damaged. Nothing has been changed or deleted. You can try again, save a copy of what’s there, or start a new {noun}. The damaged one is kept in this browser either way.</p>
        <button type="button" onClick={onRetry} className="st-hand st-button">Try again</button>
        <button type="button" onClick={() => downloadText(`Sparetime ${noun} (unreadable).txt`, raw ?? "")} className="st-hand st-button">Save a copy</button>
        <button type="button" onClick={() => setMessage(onNew() ? "" : "A copy couldn’t be kept, so nothing was changed. Save a copy first.")} className="st-hand st-button">Start a new {noun}</button>
        {message ? <p role="alert">{message}</p> : null}
      </div>
    </section>
  );
}
