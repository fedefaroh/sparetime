import { useState } from "react";
import { retryCalendar, startNewCalendar } from "@/lib/calendar-store";
import { downloadText } from "@/lib/notes-export";

/** What is saved can't be read. Nothing is touched until the person chooses. */
export default function CalendarRecovery({ raw, style, children }) {
  const [failed, setFailed] = useState(false);
  return (
    <section className="st-leaf-day" data-over={children ? true : undefined} style={style}>
      {children}
      <header><h2>What you wrote can’t be read</h2></header>
      <div className="st-leaf-body">
      <p>What’s saved on this device looks damaged. Nothing has been changed. You can try again, save a copy of it, or start with an empty calendar. The damaged copy is kept either way.</p>
      <div className="st-leaf-row">
        <button type="button" onClick={retryCalendar} className="st-hand st-wall-word">Try again</button>
        <button type="button" onClick={() => downloadText("Sparetime calendar (unreadable).txt", raw ?? "")} className="st-hand st-wall-word">Save a copy</button>
        <button type="button" onClick={() => setFailed(!startNewCalendar())} className="st-hand st-wall-word">Start empty</button>
      </div>
      {failed ? <p role="alert">A copy couldn’t be kept, so nothing was changed.</p> : null}
      </div>
    </section>
  );
}
