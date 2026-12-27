import { useEffect, useRef, useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import ResetQuestion from "@/components/sparetime/ResetQuestion";
import BackupSettings from "@/components/sparetime/settings/BackupSettings";
import RestoreReview from "@/components/sparetime/settings/RestoreReview";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useSaves } from "@/hooks/useSaves";
import { closedNote, isProgramFound } from "@/lib/availability";
import { takeRestored } from "@/lib/restored";
import { deleteSavedData } from "@/lib/saved-data";
import { savedWork } from "@/lib/saved-work";
import { readStoredString, storedKeys } from "@/lib/storage";

/**
 * Settings > Your work: what is saved on this device, with a way to each. Work whose
 * program was removed is still listed: removing a program never removes what was made in it.
 * Each program can be reset here, after asking.
 * Backup and restore live here; a chosen backup takes over the section until it is decided.
 */
export default function WorkSettings({ onOpen }) {
  const shown = new Set(useLibraryPrograms().map((program) => program.id));
  const saves = useSaves();
  const [work, setWork] = useState(null); // null until storage has been read
  const [notice, setNotice] = useState(null); // what a restore or a reset just did
  const [asking, setAsking] = useState(null); // the program whose reset is being asked about
  const noticeRef = useRef(null);
  const [backup, setBackup] = useState(null); // a backup file being looked at

  // Restoring reloads the page; this says what came back.
  useEffect(() => {
    const names = takeRestored();
    if (names) setNotice(`Restored: ${names}.`);
  }, []);

  const look = () => setWork(savedWork(readStoredString, storedKeys()));
  useEffect(() => {
    look();
    window.addEventListener("storage", look); // changed in another tab
    return () => window.removeEventListener("storage", look);
  }, []);

  const reset = ({ id, name }) => {
    setNotice(deleteSavedData(id) ? `${name} was reset.` : `${name} couldn’t be reset on this device.`);
    setAsking(null);
    look();
    // Its row is gone, so keyboard focus goes to what happened.
    requestAnimationFrame(() => noticeRef.current?.focus());
  };
  const keep = (id) => {
    setAsking(null);
    requestAnimationFrame(() => document.getElementById(`reset-${id}`)?.focus());
  };

  if (work === null || saves === null) return null;
  if (backup) return <RestoreReview backup={backup} onCancel={() => setBackup(null)} />;
  return (
    <>
      {notice ? (
        <p ref={noticeRef} role="status" tabIndex={-1} className="outline-none rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-[15px] leading-snug">
          {notice}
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
            const closed = closedNote(program.id);
            const here = shown.has(program.id) && !closed;
            const found = isProgramFound(program.id);
            const why = here ? "" : !found ? "Not available right now." : closed ? `${closed.label}.` : "Not in your programs now.";
            return (
              <li key={program.id} className="flex min-h-[3.5rem] flex-wrap items-center gap-x-3 gap-y-2 py-2">
                <ProgramGlyph program={program} />
                <span className="min-w-[8rem] flex-1">
                  <span className="block text-[15px] font-semibold">{program.name}</span>
                  <span className="block text-sm leading-snug text-[var(--st-ink-soft)]">{why ? `${line}${line.endsWith(".") ? "" : "."} ${why}` : line}</span>
                </span>
                {found ? <button
                  id={`work-${program.id}`}
                  type="button"
                  aria-label={here ? `Open ${program.name}` : `Find ${program.name} in the App Store`}
                  onClick={() => (here ? onOpen(program.id, `work-${program.id}`) : onOpen("more-programs", `work-${program.id}`, { app: program.id }))}
                  className="st-hand st-button"
                >
                  {here ? "Open" : "Find it"}
                </button> : null}
                <button id={`reset-${program.id}`} type="button" aria-label={`Reset ${program.name}`} aria-expanded={asking === program.id} onClick={() => setAsking(program.id)} className="st-hand st-button st-button-quiet">
                  Reset
                </button>
                {asking === program.id ? (
                  <ResetQuestion
                    id={program.id}
                    name={program.name}
                    onReset={() => reset(program)}
                    onKeep={() => keep(program.id)}
                    className="w-full rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : saves ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing saved yet. Write a note or draw something, and it will be listed here.</p>
      ) : null}
      {saves ? (
        <p className="text-sm leading-snug text-[var(--st-ink-soft)]">
          Photos from Camera aren’t kept here, so download the ones you want. Clearing this browser’s data clears your work too, so keep a backup of anything you would miss.
        </p>
      ) : null}
      <BackupSettings onChoose={setBackup} />
    </>
  );
}
