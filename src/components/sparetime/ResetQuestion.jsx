import { useState } from "react";
import { downloadBackup } from "@/components/sparetime/settings/BackupSettings";
import { isMade } from "@/lib/saved-data";
import { savedWork } from "@/lib/saved-work";
import { readStoredString, storedKeys } from "@/lib/storage";

/**
 * The question before resetting one program: what would be cleared, and a way to back up
 * first. Keeping everything has the focus. With nothing saved there is nothing to ask.
 */
export default function ResetQuestion({ id, name, onReset, onKeep, ...dialog }) {
  const [line] = useState(() => savedWork(readStoredString, storedKeys()).find(({ program }) => program.id === id)?.line ?? null);
  const [backedUp, setBackedUp] = useState(false);
  const titleId = `reset-title-${id}`;
  const textId = `reset-text-${id}`;

  return (
    <div
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={textId}
      onKeyDown={(event) => {
        if (event.key === "Tab") return;
        event.stopPropagation(); // a game behind this never hears these keys
        if (event.key !== "Escape") return;
        event.preventDefault();
        onKeep();
      }}
      {...dialog}
    >
      <p id={titleId} className="text-[17px] font-semibold">{line ? `Reset ${name}?` : `Nothing to reset`}</p>
      <p id={textId} className="mt-1 text-[15px] leading-snug">
        {line
          ? `${name} ${isMade(id) ? "will be empty" : "starts over as new"}, and this can’t be undone. Saved now: ${line[0].toLowerCase()}${line.slice(1)}${line.endsWith(".") ? "" : "."}`
          : `${name} hasn’t saved anything of yours yet.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {line ? (
          <>
            <button type="button" onClick={() => setBackedUp(downloadBackup())} className="st-hand st-button">Back up first</button>
            <button type="button" onClick={onReset} className="st-hand st-button">Reset</button>
          </>
        ) : null}
        <button type="button" autoFocus onClick={onKeep} className="st-hand st-button">{line ? "Keep it" : "OK"}</button>
      </div>
      <p role="status" className="mt-2 text-sm empty:hidden">{backedUp ? "A backup of everything here is downloading." : ""}</p>
    </div>
  );
}

/** The same question over the whole open program: a genuine nested dialog, which keeps Tab and Escape. */
export function ResetOverProgram(question) {
  return (
    <div className="st-reset-over">
      <ResetQuestion {...question} role="dialog" aria-modal="true" className="st-panel m-auto w-full max-w-[24rem] p-4" />
    </div>
  );
}
