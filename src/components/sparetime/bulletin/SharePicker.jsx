import { useEffect, useRef, useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { shareables } from "@/lib/bulletin-shares";
import { readStoredString } from "@/lib/storage";

const ROW = "st-hand st-button w-full justify-start whitespace-normal py-2 text-left";

/** What there is to share from the programs this person has: first which program, then what from it. */
export default function SharePicker({ onChoose, onCancel }) {
  const programs = useLibraryPrograms();
  const [found, setFound] = useState([]);
  const [from, setFrom] = useState(null);
  const headingRef = useRef(null);
  const ids = programs.map(({ id }) => id).join();
  useEffect(() => setFound(shareables(readStoredString, ids.split(","))), [ids]);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [from]);

  const open = found.find(({ id }) => id === from);
  const nameOf = (id) => programs.find((program) => program.id === id);
  return (
    <section
      aria-labelledby="share-title"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (open) setFrom(null);
        else onCancel();
      }}
      className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h4 id="share-title" ref={headingRef} tabIndex={-1} className="text-[16px] font-semibold focus:outline-none">{open ? `Share from ${nameOf(from).name}` : "Share something from Sparetime"}</h4>
        <button type="button" onClick={open ? () => setFrom(null) : onCancel} className="st-hand st-button st-button-quiet">{open ? "Back" : "Close"}</button>
      </div>
      <ul className={`grid gap-2 ${open ? "max-h-[18rem] overflow-y-auto" : "window-mid:grid-cols-2"}`}>
        {open
          ? open.items.map(({ label, share }, index) => <li key={`${label}-${index}`}><button type="button" onClick={() => onChoose(share)} className={ROW}>{label}</button></li>)
          : found.map(({ id, items }) => (
            <li key={id}>
              <button type="button" onClick={() => setFrom(id)} className={ROW}>
                <ProgramGlyph program={nameOf(id)} size={24} />
                <span className="min-w-0 flex-1">{nameOf(id).name}</span>
                <span className="text-sm font-normal text-[var(--st-ink-soft)]">{items.length}</span>
              </button>
            </li>
          ))}
      </ul>
      {open ? null : <p className="text-sm leading-snug text-[var(--st-ink-soft)]">Whatever you’ve written, drawn, played or found is here, from the apps you have. A shared note is a copy: changing the note later never changes your pin.</p>}
    </section>
  );
}
