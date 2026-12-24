import { useState } from "react";
import { retryFieldhouse, startNewFieldhouse } from "@/lib/fieldhouse-store";
import { downloadText } from "@/lib/notes-export";

/** Shown when the saved log can't be read. Nothing is changed until the person chooses. */
export default function FieldhouseProblem({ raw }) {
  const [failed, setFailed] = useState(false);
  const damaged = raw !== null;
  return (
    <div className="mx-auto max-w-[56ch] space-y-4 text-[15px] leading-relaxed">
      <h3 className="st-title">{damaged ? "Your saved log could not be read" : "Fieldhouse can't save on this device"}</h3>
      <p>
        {damaged
          ? "Nothing has been changed or deleted. You can try again, export the saved text, or start a new log. Starting a new one keeps the old data as a backup in this browser."
          : "This browser is blocking saved data. Allow it for Sparetime, then try again."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={retryFieldhouse} className="st-hand st-button">Try again</button>
        {damaged ? (
          <>
            <button type="button" onClick={() => downloadText("Fieldhouse (unreadable).txt", raw)} className="st-hand st-button">Export saved data</button>
            <button type="button" onClick={() => setFailed(!startNewFieldhouse())} className="st-hand st-button">Start a new log</button>
          </>
        ) : null}
      </div>
      {failed ? <p role="alert">A backup could not be kept, so nothing was changed. Export the saved data first.</p> : null}
    </div>
  );
}
