// What the channels leave in the log, once the moment has been heard.
const ENTRIES = [
  { line: "one-2", time: "12:00", text: "Channel One. The announcer is cut off." },
  { line: "two-2", time: "12:01", text: "Channel Two. Studio B told to stand by. No reply." },
  { line: "three-2", time: "12:03", text: "Channel Three. A caller, and a piano." },
  { line: "two-120606", time: "12:06", text: "Channel Two. Engineer at the aerial. Nothing wrong with it." },
  { line: "three-door", time: "12:06", text: "Channel Three. A door. The piano stops." },
  { line: "one-back", time: "12:11", text: "Channel One. The announcer returns." },
];
export const countEntries = (revealed) => ENTRIES.filter(({ line }) => revealed[line]).length;

/** The log of the free transmission. It fills in as the channels are heard, and is kept. */
export default function StationLog({ revealed, reached, onReplay, onArchive }) {
  return (
    <section aria-labelledby="station-log" className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
      <h3 id="station-log" className="text-sm font-semibold">Station log</h3>
      <dl className="space-y-2 text-[15px]">
        {ENTRIES.map(({ line, time, text }) => (
          <div key={line} className="flex gap-3">
            <dt className="w-12 shrink-0 tabular-nums text-[var(--st-ink-soft)]">{time}</dt>
            <dd className={revealed[line] ? "" : "text-[var(--st-ink-soft)]"}>{revealed[line] ? text : "Nothing entered yet."}</dd>
          </div>
        ))}
      </dl>
      {reached ? (
        <>
          <p className="font-display text-[1.125rem] leading-snug">Public feed silent. Channel Three active.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onReplay} className="st-hand st-button">Replay Channel Three</button>
            <button type="button" onClick={onArchive} className="st-hand st-button">Back to the archive</button>
          </div>
        </>
      ) : null}
    </section>
  );
}
