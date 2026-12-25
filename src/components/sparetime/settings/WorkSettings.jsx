import { useEffect, useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import BackupSettings from "@/components/sparetime/settings/BackupSettings";
import RestoreReview from "@/components/sparetime/settings/RestoreReview";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useSaves } from "@/hooks/useSaves";
import { takeRestored } from "@/lib/restored";
import { savedWork } from "@/lib/saved-work";
import { readStoredString, storedKeys } from "@/lib/storage";

/**
 * Settings > Your work: what is saved on this device, with a way to each. Work whose
 * program was removed is still listed: removing a program never removes what was made in it.
 * Backup and restore live here; a chosen backup takes over the section until it is decided.
 */
export default function WorkSettings({ onOpen }) {
  const shown = new Set(useLibraryPrograms().map((program) => program.id));
  const saves = useSaves();
  const [work, setWork] = useState(null); // null until storage has been read
  const [restored, setRestored] = useState(null); // what a restore just brought back
  const [backup, setBackup] = useState(null); // a backup file being looked at

  // Restoring reloads the page; this says what came back.
  useEffect(() => {
    const names = takeRestored();
    if (names) setRestored(names);
  }, []);

  useEffect(() => {
    const look = () => setWork(savedWork(readStoredString, storedKeys()));
    look();
    window.addEventListener("storage", look); // changed in another tab
    return () => window.removeEventListener("storage", look);
  }, []);

  if (work === null || saves === null) return null;
  if (backup) return <RestoreReview backup={backup} onCancel={() => setBackup(null)} />;
  return (
    <>
      {restored ? (
        <p role="status" className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-[15px] leading-snug">
          Restored: {restored}.
        </p>
      ) : null}
      <p className="text-[15px] leading-snug">
        {saves
          ? "Your work is kept in this browser, on this device, even after you remove the program you made it in."
          : "This browser isn’t keeping anything new right now. What you make lasts until this page closes."}
      </p>
      {work.length > 0 ? (
        <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {work.map(({ program, line }) => {
            const here = shown.has(program.id);
            return (
              <li key={program.id} className="flex min-h-[3.5rem] items-center gap-3 py-2">
                <ProgramGlyph program={program} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{program.name}</span>
                  <span className="block text-sm leading-snug text-[var(--st-ink-soft)]">{here ? line : `${line}${line.endsWith(".") ? "" : "."} Not installed now.`}</span>
                </span>
                <button
                  id={`work-${program.id}`}
                  type="button"
                  aria-label={here ? `Open ${program.name}` : `Find ${program.name} in the App Store`}
                  onClick={() => (here ? onOpen(program.id, `work-${program.id}`) : onOpen("more-programs", `work-${program.id}`, { app: program.id }))}
                  className="st-hand st-button"
                >
                  {here ? "Open" : "Find it"}
                </button>
              </li>
            );
          })}
        </ul>
      ) : saves ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing saved yet. Write a note or draw something, and it will be listed here.</p>
      ) : null}
      {saves ? (
        <p className="text-sm leading-snug text-[var(--st-ink-soft)]">
          Photos aren’t kept here, so download the ones you want. Clearing this browser’s data clears your work too, so keep a backup of anything you would miss.
        </p>
      ) : null}
      <BackupSettings onChoose={setBackup} />
    </>
  );
}
