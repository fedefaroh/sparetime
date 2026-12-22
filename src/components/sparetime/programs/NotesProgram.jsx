import { useEffect, useMemo, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import NoteEditor from "@/components/sparetime/notes/NoteEditor";
import NotesList from "@/components/sparetime/notes/NotesList";
import NotesRecovery from "@/components/sparetime/notes/NotesRecovery";
import RecentlyDeleted from "@/components/sparetime/notes/RecentlyDeleted";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { exportNote } from "@/lib/notes-export";
import {
  createNote,
  deleteNote,
  isActive,
  loadNotes,
  purgeNote,
  restoreNote,
  selectNote,
  updateNote,
  useNotesStore,
} from "@/lib/notes-store";

const NOT_SAVED = "That change could not be saved on this device, so nothing was changed.";

/**
 * Notes: a local plain-text notebook. Phones show the list or the editor inside
 * the same window; from the sm breakpoint up both sit side by side. Every edit
 * is written straight to the store, so closing or refreshing never loses input.
 * Recently Deleted replaces both views until the visitor goes back.
 */
export default function NotesProgram() {
  const store = useNotesStore();
  const closeProgram = useCloseProgram();
  const [view, setView] = useState("list"); // list | editor | trash
  const [confirmId, setConfirmId] = useState(null);
  const [freshId, setFreshId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    loadNotes();
  }, []);

  const notes = useMemo(
    () => store.notes.filter(isActive).sort((a, b) => b.updatedAt - a.updatedAt),
    [store.notes],
  );
  const deleted = useMemo(
    () => store.notes.filter((n) => !isActive(n)).sort((a, b) => b.deletedAt - a.deletedAt),
    [store.notes],
  );
  const current = notes.find((n) => n.id === store.selectedId) ?? null;

  const go = (nextView) => {
    setNotice("");
    setConfirmId(null);
    setView(nextView);
  };

  const newNote = () => {
    setFreshId(createNote());
    go("editor");
  };
  const openNote = (id) => {
    selectNote(id);
    go("editor");
  };
  const removeNote = () => {
    if (!current) return;
    if (deleteNote(current.id)) go("list");
    else {
      setConfirmId(null);
      setNotice(NOT_SAVED);
    }
  };
  const restore = (id) => {
    setNotice("");
    if (restoreNote(id)) setView("list");
    else setNotice(NOT_SAVED);
  };
  const purge = (id) => {
    setNotice("");
    if (!purgeNote(id)) setNotice(NOT_SAVED);
  };

  const menuItems =
    store.phase !== "ready"
      ? []
      : view === "trash"
        ? [{ label: "Back to notes", onSelect: () => go("list") }]
        : [
            { label: "New note", onSelect: newNote },
            ...(view === "editor" ? [{ label: "All notes", onSelect: () => go("list") }] : []),
            ...(current
              ? [
                  { label: "Export note", onSelect: () => exportNote(current) },
                  { label: "Delete note", onSelect: () => setConfirmId(current.id) },
                ]
              : []),
            { label: `Recently Deleted (${deleted.length})`, onSelect: () => go("trash") },
          ];

  return (
    <ProgramWindow title="Notes" flush menuItems={menuItems} onClose={closeProgram}>
      {store.phase === "idle" ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">Opening notes…</p>
      ) : store.phase === "unreadable" ? (
        <NotesRecovery raw={store.raw} />
      ) : (
        <div className="absolute inset-0 flex flex-col">
          {notice ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 border-b border-[var(--st-line)] bg-[var(--st-paper-deep)] px-3 py-2 text-sm"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="st-hand min-h-[2.75rem] px-2 text-xs underline"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {view === "trash" ? (
            <RecentlyDeleted
              notes={deleted}
              onBack={() => go("list")}
              onRestore={restore}
              onPurge={purge}
            />
          ) : (
            <div className="flex min-h-0 flex-1">
              <NotesList
                notes={notes}
                selectedId={store.selectedId}
                saveStatus={store.saveStatus}
                onNew={newNote}
                onOpen={openNote}
                className={`${
                  view === "list" ? "flex" : "hidden"
                } min-w-0 flex-1 flex-col window-notes:flex window-notes:w-56 window-notes:flex-none window-notes:shrink-0 window-notes:border-r window-notes:border-[var(--st-line)]`}
              />
              {current ? (
                <NoteEditor
                  key={current.id}
                  note={current}
                  saveStatus={store.saveStatus}
                  autoFocusTitle={freshId === current.id}
                  confirming={confirmId === current.id}
                  onChange={(patch) => updateNote(current.id, patch)}
                  onBack={() => go("list")}
                  onExport={() => exportNote(current)}
                  onAskDelete={() => setConfirmId(current.id)}
                  onCancelDelete={() => setConfirmId(null)}
                  onDelete={removeNote}
                  className={`${view === "editor" ? "flex" : "hidden"} min-w-0 flex-1 flex-col window-notes:flex`}
                />
              ) : (
                <div className="hidden min-w-0 flex-1 items-center justify-center p-6 text-sm text-[var(--st-ink-soft)] window-notes:flex">
                  No note selected.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ProgramWindow>
  );
}