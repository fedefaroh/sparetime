import { useState } from "react";
import { retryCalendar, startNewCalendar } from "@/lib/calendar-store";
import { downloadText } from "@/lib/notes-export";

/** What is saved can't be read. Nothing is touched until the person chooses. */
export default function CalendarRecovery({ raw }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="mx-auto max-w-[56ch] space-y-4 text-[15px] leading-relaxed">
      <h3 className="text-[16px] font-semibold">What you wrote can’t be read</h3>
      <p>What’s saved on this device looks damaged. Nothing has been changed. You can try again, save a copy of it, or start with an empty calendar. The damaged copy is kept either way.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={retryCalendar} className="st-hand st-button">Try again</button>
        <button type="button" onClick={() => downloadText("Sparetime calendar (unreadable).txt", raw ?? "")} className="st-hand st-button">Save a copy</button>
        <button type="button" onClick={() => setFailed(!startNewCalendar())} className="st-hand st-button">Start empty</button>
      </div>
      {failed ? <p role="alert">A copy couldn’t be kept, so nothing was changed.</p> : null}
    </div>
  );
}
