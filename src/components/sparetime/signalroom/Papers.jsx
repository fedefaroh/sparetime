import { useState } from "react";
import PaperRows from "@/components/sparetime/signalroom/PaperRows";
import { PAPERS } from "@/lib/signal-case";

/** The papers on the desk, one open at a time. */
export default function Papers() {
  const [open, setOpen] = useState(PAPERS[0].id);
  return (
    <section aria-labelledby="papers-title" className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
      <h3 id="papers-title" className="text-[1rem] font-semibold">Papers</h3>
      <div className="grid grid-cols-2 gap-2">
        {PAPERS.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={open === id} aria-controls="paper" onClick={() => setOpen(id)} className={`st-hand st-button w-full ${open === id ? "st-on" : ""}`}>{name}</button>
        ))}
      </div>
      <div id="paper" aria-live="polite" className="border-t border-[var(--st-line)] pt-3">
        <PaperRows rows={PAPERS.find(({ id }) => id === open).rows} />
      </div>
    </section>
  );
}
