import EvidenceList from "@/components/sparetime/signalroom/EvidenceList";
import { CorrectedEntry } from "@/components/sparetime/signalroom/CaseLog";

/** The finished log: every correction, the back of the card, and one more recording. */
export default function CompletedLog({ desk, pages, ending, archiveLabel, onReplay, onArchive, onDesktop }) {
  return (
    <div className="grid gap-4 window-wide:grid-cols-2 window-wide:items-start">
      <section aria-labelledby="completed-log" className="space-y-4 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
        <h3 id="completed-log" className="font-display text-[1.375rem] leading-tight">The log, corrected</h3>
        <ol className="space-y-4">
          {pages.map((page) => <li key={page.id}><CorrectedEntry page={page} /></li>)}
        </ol>
      </section>
      <div className="space-y-4">
        <section aria-label="The card" className="space-y-2 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
          <p className="text-[15px]">The tape on the card has dried out. There is more pencil on the back.</p>
          <p className="font-display text-[1.25rem] leading-snug">{ending.card}</p>
        </section>
        <EvidenceList desk={desk} evidence={[ending.recording]} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onArchive} className="st-hand st-button">{archiveLabel}</button>
          <button type="button" onClick={onDesktop} className="st-hand st-button">Return to the desktop</button>
          <button type="button" onClick={onReplay} className="st-hand st-button">Start the case again</button>
        </div>
      </div>
    </div>
  );
}
