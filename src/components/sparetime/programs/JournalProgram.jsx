import { useEffect, useMemo, useState } from "react";
import JournalList from "@/components/sparetime/journal/JournalList";
import JournalPage, { longDate } from "@/components/sparetime/journal/JournalPage";
import JournalRecovery from "@/components/sparetime/journal/JournalRecovery";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { dayKey, deleteEntry, journalDays, loadJournal, useJournalStore, writeEntry } from "@/lib/journal-store";
import { downloadText } from "@/lib/notes-export";

/**
 * Sparetime Journal: one page a day, opening on today. Every keystroke goes
 * straight to the store. Phones show the page or the list; from the
 * window-notes width up both sit side by side.
 */
export default function JournalProgram() {
  const { phase, entries, saveStatus, raw } = useJournalStore();
  const closeProgram = useCloseProgram();
  const [day, setDay] = useState(() => dayKey(new Date()));
  const [view, setView] = useState("page"); // page | list, on small screens
  const days = useMemo(() => journalDays(entries), [entries]);

  useEffect(() => {
    loadJournal();
  }, []);

  // `stay` keeps focus in the date picker while a date is being chosen.
  const open = (next, { stay = false } = {}) => {
    setDay(next);
    setView("page");
    if (stay) return;
    requestAnimationFrame(() => document.getElementById("journal-day")?.focus({ preventScroll: true }));
  };

  const listClass = `${view === "list" ? "flex" : "hidden"} min-w-0 flex-1 flex-col window-notes:flex window-notes:w-56 window-notes:flex-none window-notes:shrink-0 window-notes:border-r window-notes:border-[var(--st-line)]`;
  const pageClass = `${view === "page" ? "flex" : "hidden"} min-w-0 flex-1 flex-col window-notes:flex`;

  return (
    <ProgramWindow title="Sparetime Journal" flush onClose={closeProgram}>
      {phase === "idle" ? (
        <p className="p-4 text-sm text-[var(--st-ink-soft)]">Opening your journal…</p>
      ) : phase === "unreadable" ? (
        <JournalRecovery raw={raw} />
      ) : (
        <div className="absolute inset-0 flex">
          <JournalList days={days} entries={entries} selected={day} onOpen={open} className={listClass} />
          <JournalPage
            key={day}
            day={day}
            entry={entries[day]}
            saveStatus={saveStatus}
            onChange={(body) => writeEntry(day, body)}
            onList={() => setView("list")}
            onExport={() => downloadText(`Sparetime Journal ${day}.txt`, `${longDate(day)}\n\n${entries[day].body}`)}
            onDelete={() => deleteEntry(day)}
            className={pageClass}
          />
        </div>
      )}
    </ProgramWindow>
  );
}
