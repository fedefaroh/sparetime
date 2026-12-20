import { useEffect, useMemo, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import NoteEditor from "@/components/sparetime/notes/NoteEditor";
import NotesList from "@/components/sparetime/notes/NotesList";
import NotesRecovery from "@/components/sparetime/notes/NotesRecovery";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { exportNote } from "@/lib/notes-export";
import {
  createNote,
  deleteNote,
  loadNotes,
  selectNote,
  updateNote,
  useNotesStore,
} from "@/lib/notes-store";

/**
 * Notes: a local plain-text notebook. Phones show the list or the editor inside
 * the same window; from the sm breakpoint up both sit side by side. Every edit
 * is written straight to the store, so closing or refreshing never loses input.
 */
export default function NotesProgram() {
  const store = useNotesStore();
  const closeProgram = useCloseProgram();
  const [view, setView] = useState("list");
  const [confirmId, setConfirmId] = useState(null);
  const [freshId, setFreshId] = useState(null);

  useEffect(() => {
    loadNotes();
  }, []);

  const notes = useMemo(
    () => [...store.notes].sort((a, b) => b.updatedAt - a.updatedAt),
    [store.notes],
  );
  const current = store.notes.find((n) => n.id === store.selectedId) ?? null;

  const newNote = () => {
    setFreshId(createNote());
    setConfirmId(null);
    setView("editor");
  };
  const openNote = (id) => {
    selectNote(id);
    setConfirmId(null);
    setView("editor");
  };
  const removeNote = () => {
    if (!current) return;
    deleteNote(current.id);
    setConfirmId(null);
    setView("list");
  };

  const menuItems =
    store.phase !== "ready"
      ? []
      : [
          { label: "New note", onSelect: newNote },
          ...(view === "editor" ? [{ label: "All notes", onSelect: () => setView("list") }] : []),
          ...(current
            ? [
                { label: "Export note", onSelect: () => exportNote(current) },
                { label: "Delete note", onSelect: () => setConfirmId(current.id) },
              ]
            : []),
        ];

  return (
    <ProgramWindow title="Notes" flush menuItems={menuItems} onClose={closeProgram}>
      {store.phase === "idle" ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">Opening notes…</p>
      ) : store.phase === "unreadable" ? (
        <NotesRecovery raw={store.raw} />
      ) : (
        <div className="absolute inset-0 flex">
          <NotesList
            notes={notes}
            selectedId={store.selectedId}
            saveStatus={store.saveStatus}
            onNew={newNote}
            onOpen={openNote}
            className={`${
              view === "list" ? "flex" : "hidden"
            } min-w-0 flex-1 flex-col sm:flex sm:w-56 sm:flex-none sm:shrink-0 sm:border-r sm:border-[var(--st-line)]`}
          />
          {current ? (
            <NoteEditor
              key={current.id}
              note={current}
              saveStatus={store.saveStatus}
              autoFocusTitle={freshId === current.id}
              confirming={confirmId === current.id}
              onChange={(patch) => updateNote(current.id, patch)}
              onBack={() => setView("list")}
              onExport={() => exportNote(current)}
              onAskDelete={() => setConfirmId(current.id)}
              onCancelDelete={() => setConfirmId(null)}
              onDelete={removeNote}
              className={`${view === "editor" ? "flex" : "hidden"} min-w-0 flex-1 flex-col sm:flex`}
            />
          ) : (
            <div className="hidden min-w-0 flex-1 items-center justify-center p-6 text-sm text-[var(--st-ink-soft)] sm:flex">
              No note selected.
            </div>
          )}
        </div>
      )}
    </ProgramWindow>
  );
}