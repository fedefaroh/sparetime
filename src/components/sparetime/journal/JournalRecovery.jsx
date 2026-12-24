import { useState } from "react";
import { retryJournal, startNewJournal } from "@/lib/journal-store";
import { downloadText } from "@/lib/notes-export";

/** Shown when the saved journal can't be read. Nothing is changed until the person chooses. */
export default function JournalRecovery({ raw }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="absolute inset-0 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[56ch] space-y-4 text-[15px] leading-relaxed">
        <h3 className="st-title">Your saved journal could not be read</h3>
        <p>
          Nothing has been changed or deleted. You can try again, export the saved text, or start a new journal.
          Starting a new one keeps the old data as a backup in this browser.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={retryJournal} className="st-hand st-button">Try again</button>
          <button type="button" onClick={() => downloadText("Sparetime Journal (unreadable).txt", raw ?? "")} className="st-hand st-button">Export saved data</button>
          <button type="button" onClick={() => setFailed(!startNewJournal())} className="st-hand st-button">Start a new journal</button>
        </div>
        {failed ? <p role="alert">A backup could not be kept, so nothing was changed. Export the saved data first.</p> : null}
      </div>
    </div>
  );
}
