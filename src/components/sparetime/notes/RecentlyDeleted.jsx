import { useState } from "react";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

function formatTime(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function RecentlyDeleted({ notes, onBack, onRestore, onPurge }) {
  const [confirmId, setConfirmId] = useState(null);

  return (
    <section aria-label="Recently Deleted" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-[var(--st-line)] p-2">
        <button type="button" onClick={onBack} className={BUTTON}>
          &larr; Back to notes
        </button>
        <h3 className="text-[14px] font-semibold">Recently Deleted</h3>
      </div>

      {notes.length === 0 ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">No deleted notes.</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {notes.map((note) => {
            const label = note.title.trim() || "Untitled";
            return (
              <li key={note.id} className="border-b border-[var(--st-line)] p-3">
                <p className="truncate text-sm">{label}</p>
                <p className="text-xs text-[var(--st-ink-soft)]">
                  Deleted {formatTime(note.deletedAt)}
                </p>
                {note.body ? (
                  <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-[var(--st-ink-soft)]">
                    {note.body}
                  </p>
                ) : null}

                {confirmId === note.id ? (
                  <div role="alertdialog" aria-label="Confirm permanent delete" className="mt-2 space-y-2">
                    <p className="text-sm">
                      Permanently delete “{label}”? This cannot be undone.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null);
                          onPurge(note.id);
                        }}
                        className={BUTTON}
                      >
                        Delete permanently
                      </button>
                      <button type="button" onClick={() => setConfirmId(null)} className={BUTTON}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => onRestore(note.id)} className={BUTTON}>
                      Restore
                    </button>
                    <button type="button" onClick={() => setConfirmId(note.id)} className={BUTTON}>
                      Delete permanently
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}