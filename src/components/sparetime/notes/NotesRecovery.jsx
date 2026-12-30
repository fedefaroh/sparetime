import { useState } from "react";
import { downloadText } from "@/lib/notes-export";
import { retryLoad, startNewNotebook } from "@/lib/notes-store";

const BUTTON = "st-hand st-button";

export default function NotesRecovery({ raw }) {
  const [message, setMessage] = useState("");

  const startFresh = () => {
    if (!startNewNotebook()) {
      setMessage("A backup could not be kept, so nothing was changed. Export the saved data first.");
    }
  };

  return (
    <div className="st-notes-sheet">
      <div className="space-y-4">
        <h2>Your saved notes could not be read</h2>
        <p>
          The notes stored on this device look damaged. Nothing has been changed or deleted. You can
          try again, export the raw saved text, or start a new notebook. Starting a new notebook
          keeps the damaged data as a backup in this browser.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={retryLoad} className={BUTTON}>
            Try again
          </button>
          <button
            type="button"
            onClick={() => downloadText("Sparetime notes (unreadable).txt", raw ?? "")}
            className={BUTTON}
          >
            Export saved data
          </button>
          <button type="button" onClick={startFresh} className={BUTTON}>
            Start a new notebook
          </button>
        </div>
        {message ? (
          <p role="alert" className="text-[var(--st-ink)]">
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}