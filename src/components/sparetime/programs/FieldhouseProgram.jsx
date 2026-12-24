import { useEffect, useState } from "react";
import EntryForm from "@/components/sparetime/fieldhouse/EntryForm";
import EntryList from "@/components/sparetime/fieldhouse/EntryList";
import FieldhouseProblem from "@/components/sparetime/fieldhouse/FieldhouseProblem";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { deleteEntry, loadFieldhouse, pastActivities, saveEntry, useFieldhouse } from "@/lib/fieldhouse-store";

/** Fieldhouse: a log of workouts and games. Kept on this device. */
export default function FieldhouseProgram() {
  const { phase, entries, raw } = useFieldhouse();
  const closeProgram = useCloseProgram();
  const [editing, setEditing] = useState(null); // { entry } while the form is open; entry is null for a new one

  useEffect(() => {
    loadFieldhouse();
  }, []);

  // The form closes only when the change was saved.
  const closeIf = (saved) => {
    if (saved) setEditing(null);
    return saved;
  };

  let body;
  if (phase === "idle") body = <p className="text-sm text-[var(--st-ink-soft)]">Opening your log…</p>;
  else if (phase !== "ready") body = <FieldhouseProblem raw={raw} />;
  else if (editing) {
    body = (
      <EntryForm
        entry={editing.entry}
        activities={pastActivities(entries)}
        onSave={(entry) => closeIf(saveEntry(entry))}
        onCancel={() => setEditing(null)}
        onDelete={() => closeIf(deleteEntry(editing.entry.id))}
      />
    );
  } else {
    body = (
      <div className="mx-auto max-w-[40rem] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] text-[var(--st-ink-soft)]">Workouts and games</p>
          <button type="button" onClick={() => setEditing({ entry: null })} className="st-hand st-button st-button-primary">Add entry</button>
        </div>
        <EntryList entries={entries} onEdit={(entry) => setEditing({ entry })} />
      </div>
    );
  }

  return <ProgramWindow title="Fieldhouse" onClose={closeProgram}>{body}</ProgramWindow>;
}
