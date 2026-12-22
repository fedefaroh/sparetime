import { useEffect, useRef } from "react";
import SaveStatus from "@/components/sparetime/notes/SaveStatus";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

export default function NoteEditor({
  note,
  saveStatus,
  autoFocusTitle,
  confirming,
  onChange,
  onBack,
  onExport,
  onAskDelete,
  onCancelDelete,
  onDelete,
  className,
}) {
  const titleRef = useRef(null);

  useEffect(() => {
    if (autoFocusTitle) titleRef.current?.focus({ preventScroll: true });
  }, [autoFocusTitle]);

  const label = note.title.trim() || "Untitled";

  return (
    <section aria-label="Note editor" className={className}>
      <div className="flex items-center gap-2 border-b border-[var(--st-line)] p-2 window-notes:hidden">
        <button type="button" onClick={onBack} className={BUTTON}>
          &larr; All notes
        </button>
      </div>

      <input
        ref={titleRef}
        type="text"
        value={note.title}
        onChange={(event) => onChange({ title: event.target.value })}
        placeholder="Untitled"
        aria-label="Note title"
        maxLength={200}
        className="w-full cursor-text border-0 border-b border-[var(--st-line)] bg-[var(--st-field)] px-4 py-3 text-base outline-none focus-visible:outline-offset-[-2px]"
      />

      <textarea
        value={note.body}
        onChange={(event) => onChange({ body: event.target.value })}
        placeholder="Write here…"
        aria-label="Note text"
        className="min-h-0 w-full flex-1 cursor-text resize-none overflow-y-auto border-0 bg-[var(--st-field)] px-4 py-3 text-base leading-relaxed outline-none focus-visible:outline-offset-[-2px]"
      />

      <div className="border-t border-[var(--st-line)] p-2">
        {confirming ? (
          <div role="alertdialog" aria-label="Confirm delete" className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-sm">
              Move “{label}” to Recently Deleted? You can restore it later.
            </p>
            <button type="button" onClick={onDelete} className={BUTTON}>
              Delete note
            </button>
            <button type="button" onClick={onCancelDelete} className={BUTTON}>
              Keep it
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <SaveStatus status={saveStatus} />
            </div>
            <button type="button" onClick={onExport} className={BUTTON}>
              Export
            </button>
            <button type="button" onClick={onAskDelete} className={BUTTON}>
              Delete
            </button>
          </div>
        )}
      </div>
    </section>
  );
}