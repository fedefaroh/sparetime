import { useEffect, useRef, useState } from "react";
import Choice from "@/components/sparetime/settings/Choice";
import { downloadBackup } from "@/components/sparetime/settings/BackupSettings";
import { SETTINGS, restoreBackup, reviewBackup } from "@/lib/backup";
import { noteRestored } from "@/lib/restored";
import { readStoredString, storedKeys } from "@/lib/storage";

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;
const sentence = (text) => (text.endsWith(".") ? text : `${text}.`);
const list = (names) => new Intl.ListFormat("en", { type: "conjunction" }).format(names);
const inText = ({ id, name }) => (id === SETTINGS ? "your settings" : name);

function effect({ id, state, here, added, updated }) {
  if (state === "same") return "Already here.";
  if (state === "unreadable") return "This part of the file can’t be restored.";
  if (state === "add") return `Joins the notes here: ${[added > 0 && `${added} added`, updated > 0 && `${some(updated, "newer version", "newer versions")}`].filter(Boolean).join(", ") || "an older copy"}.`;
  if (state === "replace") return id === SETTINGS ? "Replaces the settings here." : `Replaces what is here: ${sentence(here[0].toLowerCase() + here.slice(1))}`;
  return "";
}

/**
 * A chosen backup, before anything changes: what is in it, what each part would do here,
 * and a tick for each. Replacing anything asks once more, with a way to back up first.
 */
export default function RestoreReview({ backup, onCancel }) {
  const [items] = useState(() => reviewBackup(backup.data, readStoredString, storedKeys()));
  const possible = items.filter(({ state }) => state !== "same" && state !== "unreadable");
  const [ticked, setTicked] = useState(() => new Set(possible.map(({ id }) => id)));
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");
  const headingRef = useRef(null);
  const keepRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);
  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);

  const chosen = possible.filter(({ id }) => ticked.has(id));
  const replaced = chosen.filter(({ state }) => state === "replace");
  const made = backup.made ? new Date(backup.made).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : null;

  const tick = (id, on) => {
    setAsking(false);
    setTicked((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const cancel = () => {
    onCancel();
    requestAnimationFrame(() => document.getElementById("restore-file")?.focus());
  };
  const restore = () => {
    if (restoreBackup(backup.data, chosen.map(({ id }) => id), window.localStorage)) {
      noteRestored(list(chosen.map(inText)));
      window.location.reload(); // every program starts from what was just restored
      return;
    }
    setAsking(false);
    setMessage("It couldn’t be restored: this browser has no room for it, or isn’t keeping anything. What was here is still here.");
  };

  return (
    <section aria-labelledby="restore-heading" className="space-y-4">
      <div>
        <h4 id="restore-heading" ref={headingRef} tabIndex={-1} className="text-[17px] font-semibold outline-none">
          {made ? `Your backup from ${made}` : "Your backup"}
        </h4>
        <p className="mt-1 text-[15px] leading-snug">
          {possible.length ? "Choose what to bring back. Nothing has changed yet." : "Everything in it that can be restored is already here."}
        </p>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <Choice
            key={item.id}
            label={item.name}
            detail={`${sentence(item.line)} ${effect(item)}`.trim()}
            disabled={!possible.includes(item)}
            checked={ticked.has(item.id)}
            onChange={(event) => tick(item.id, event.target.checked)}
          />
        ))}
      </div>
      {asking ? (
        <div
          role="alertdialog"
          aria-label="Replace what is here"
          aria-describedby="restore-question"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            event.preventDefault();
            setAsking(false);
          }}
          className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3"
        >
          <p id="restore-question" className="text-[15px] leading-snug">
            This replaces what is here for {list(replaced.map(inText))}. It can’t be undone unless you back up this device first.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setMessage(downloadBackup() ? "A backup of this device is downloading." : "")} className="st-hand st-button">Back up first</button>
            <button type="button" onClick={restore} className="st-hand st-button">Replace</button>
            <button ref={keepRef} type="button" onClick={() => setAsking(false)} className="st-hand st-button">Don’t replace</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {possible.length ? (
            <button type="button" disabled={!chosen.length} onClick={() => (replaced.length ? setAsking(true) : restore())} className="st-hand st-button st-button-primary">
              Restore
            </button>
          ) : null}
          <button type="button" onClick={cancel} className="st-hand st-button">{possible.length ? "Cancel" : "Back"}</button>
        </div>
      )}
      <p role="status" className="text-sm leading-snug empty:hidden">{message}</p>
    </section>
  );
}
