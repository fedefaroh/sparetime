import SaveStatus from "@/components/sparetime/notes/SaveStatus";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

function formatTime(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function NotesList({ notes, selectedId, saveStatus, onNew, onOpen, className }) {
  return (
    <section aria-label="All notes" className={className}>
      <div className="border-b border-[var(--st-line)] p-3">
        <button type="button" onClick={onNew} className={`${BUTTON} w-full`}>
          New note
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">
          No notes yet. Press New note and write a sentence.
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {notes.map((note) => {
            const selected = note.id === selectedId;
            return (
              <li key={note.id} className="border-b border-[var(--st-line)]">
                <button
                  type="button"
                  onClick={() => onOpen(note.id)}
                  aria-current={selected ? "true" : undefined}
                  className={`st-hand block min-h-[2.75rem] w-full border-l-2 px-3 py-2 text-left hover:bg-[var(--st-paper-deep)] ${
                    selected
                      ? "border-l-[var(--st-ink)] bg-[var(--st-paper)]"
                      : "border-l-transparent"
                  }`}
                >
                  <span className="block truncate text-sm">{note.title.trim() || "Untitled"}</span>
                  <span className="mt-0.5 block text-xs text-[var(--st-ink-soft)]">
                    {formatTime(note.updatedAt)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {saveStatus === "failed" ? (
        <div className="border-t border-[var(--st-line)] p-3">
          <SaveStatus status="failed" />
        </div>
      ) : null}
    </section>
  );
}