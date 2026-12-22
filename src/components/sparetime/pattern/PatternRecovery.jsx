import { useState } from "react";
import { downloadText } from "@/lib/notes-export";
import { retryLoad, startNewPattern } from "@/lib/pattern-store";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

export default function PatternRecovery({ raw }) {
  const [message, setMessage] = useState("");

  const startFresh = () => {
    if (!startNewPattern()) {
      setMessage("A backup could not be kept, so nothing was changed. Export the saved data first.");
    }
  };

  return (
    <div className="mx-auto max-w-[56ch] space-y-4 text-sm leading-relaxed">
      <h3 className="text-[15px] font-semibold">Your saved pattern could not be opened</h3>
      <p>
        The pattern stored on this device looks damaged. Nothing has been changed or deleted. You
        can try again, export the raw saved text, or start a new pattern. Starting a new pattern
        keeps the damaged data as a backup in this browser.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={retryLoad} className={BUTTON}>
          Try again
        </button>
        <button
          type="button"
          onClick={() => downloadText("Sparetime pattern (unreadable).txt", raw ?? "")}
          className={BUTTON}
        >
          Export saved data
        </button>
        <button type="button" onClick={startFresh} className={BUTTON}>
          Start a new pattern
        </button>
      </div>
      {message ? <p role="alert">{message}</p> : null}
    </div>
  );
}