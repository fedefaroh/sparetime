import { useEffect, useRef, useState } from "react";
import { MAX_FILE_BYTES, backupData, backupFilename, backupText, readBackup } from "@/lib/backup";
import { downloadText } from "@/lib/notes-export";
import { readStoredString, storedKeys } from "@/lib/storage";

/** Saves everything here to one file. False when there is nothing to save yet. */
export function downloadBackup() {
  const data = backupData(readStoredString, storedKeys());
  if (!Object.keys(data).length) return false;
  const now = new Date();
  downloadText(backupFilename(now), backupText(data, now), "application/json");
  return true;
}

/** Your work > Backup: one button to make the file, one to bring a file back. */
export default function BackupSettings({ onChoose }) {
  const fileRef = useRef(null);
  const statusRef = useRef(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (message) statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  const make = () => setMessage(downloadBackup() ? "Your backup is downloading. Keep the file somewhere safe." : "There is nothing to back up yet.");
  const choose = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be chosen again
    if (!file) return;
    setMessage("");
    try {
      const backup = file.size > MAX_FILE_BYTES ? { error: "This isn’t a Sparetime backup." } : readBackup(await file.text());
      if (backup.error) setMessage(`${backup.error} Nothing was changed.`);
      else onChoose(backup);
    } catch {
      setMessage("This file couldn’t be opened. Nothing was changed.");
    }
  };

  return (
    <section aria-labelledby="backup-heading" className="space-y-3 border-t border-[var(--st-line)] pt-5">
      <div>
        <h4 id="backup-heading" className="text-[15px] font-semibold">Backup</h4>
        <p className="mt-1 text-[15px] leading-snug">One file with all your work, your name and your settings. Use it to bring everything back, here or on another device.</p>
        <p className="mt-1 text-sm leading-snug text-[var(--st-ink-soft)]">The file isn’t locked: anyone who has it can read what’s in it.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={make} className="st-hand st-button">Back up</button>
        <button id="restore-file" type="button" onClick={() => fileRef.current?.click()} className="st-hand st-button">Restore from a file</button>
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={choose} tabIndex={-1} aria-hidden="true" className="hidden" />
      </div>
      <p ref={statusRef} role="status" className="text-sm leading-snug empty:hidden">{message}</p>
    </section>
  );
}
