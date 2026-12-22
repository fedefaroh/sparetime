import { useState } from "react";
import { downloadText } from "@/lib/notes-export";
import { retryLoad, startNewNotebook } from "@/lib/notes-store";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

export default function NotesRecovery({ raw }) {
  const [message, setMessage] = useState("");

  const startFresh = () => {
    if (!startNewNotebook()) {
      setMessage("A backup could not be kept, so nothing was changed. Export the saved data first.");
    }
  };

  return (
    <div className="absolute inset-0 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[56ch] space-y-4 text-sm leading-relaxed">
        <h3 className="text-[15px] font-semibold">Your saved notes could not be read</h3>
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