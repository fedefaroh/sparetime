import { useState } from "react";
import { dayDate } from "@/lib/journal-store";

export const longDate = (day) => dayDate(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

/** One day's page: its date, the text, and Export or Delete once something is written. */
export default function JournalPage({ day, entry, saveStatus, onChange, onList, onExport, onDelete, className }) {
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState(false);
  const label = longDate(day);

  const remove = () => {
    setConfirming(false);
    setProblem(!onDelete());
  };

  return (
    <section aria-label="Journal page" className={className}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--st-line)] px-4 py-3">
        <button type="button" onClick={onList} className="st-hand st-button st-button-quiet -ml-2 window-notes:hidden">
          <span aria-hidden="true">&larr;</span> All entries
        </button>
        <h3 id="journal-day" tabIndex={-1} className="font-display text-[1.4rem] leading-tight outline-none">{label}</h3>
      </header>
      <textarea
        value={entry?.body ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write about the day…"
        aria-label={`Entry for ${label}`}
        className="min-h-0 w-full flex-1 cursor-text resize-none overflow-y-auto border-0 bg-[var(--st-field)] px-4 py-3 text-base leading-relaxed outline-none focus-visible:outline-offset-[-2px]"
      />
      <footer className="flex min-h-[3.75rem] flex-wrap items-center gap-2 border-t border-[var(--st-line)] p-2">
        {confirming ? (
          <div role="alertdialog" aria-label="Confirm delete" className="flex w-full flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 pl-2 text-sm">Delete the entry for {label}? This can&apos;t be undone.</p>
            <button type="button" onClick={remove} className="st-hand st-button">Delete entry</button>
            <button type="button" autoFocus onClick={() => setConfirming(false)} className="st-hand st-button">Keep it</button>
          </div>
        ) : (
          <>
            <div className="min-w-0 flex-1 pl-2 text-sm">
              {problem ? (
                <p role="alert">That entry could not be deleted on this device, so nothing was changed.</p>
              ) : saveStatus === "failed" ? (
                <p role="alert">Not saved on this device. Your writing stays here only while this page is open. Use Export to keep a copy.</p>
              ) : saveStatus === "saved" ? (
                <p role="status" className="text-[var(--st-ink-soft)]">Saved on this device</p>
              ) : null}
            </div>
            {entry ? (
              <>
                <button type="button" onClick={onExport} className="st-hand st-button">Export</button>
                <button type="button" onClick={() => { setProblem(false); setConfirming(true); }} className="st-hand st-button">Delete</button>
              </>
            ) : null}
          </>
        )}
      </footer>
    </section>
  );
}
