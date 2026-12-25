import Lines from "@/components/sparetime/signalroom/Lines";

const linesOf = (item) => item.steps.flatMap((s) => (s.cues ? s.cues.map((c) => c.line) : s.line ? [s.line] : []));

function Paper({ rows }) {
  return (
    <dl className="space-y-2 border-t border-[var(--st-line)] pt-3 text-[15px] leading-relaxed">
      {rows.map(([label, text]) => (
        <div key={label} className="flex gap-3">
          <dt className="w-20 shrink-0 tabular-nums text-[var(--st-ink-soft)]">{label}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Evidence to go through in any order: recordings with a timed transcript, and papers to read. */
export default function EvidenceList({ desk, evidence }) {
  return (
    <ul className="space-y-3">
      {evidence.map((item) => {
        const paper = Boolean(item.rows);
        const on = desk.clip === item.id;
        const done = desk.heard[item.id];
        return (
          <li key={item.id} id={`evidence-${item.id}`} className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-[1rem] font-semibold leading-tight">{item.name}</h4>
                <p className="mt-1 text-sm text-[var(--st-ink-soft)]">{item.origin}</p>
              </div>
              {paper && done ? null : (
                <button
                  type="button"
                  aria-label={`${paper ? "Read" : on ? "Stop" : done ? "Replay" : "Play"} ${item.name}`}
                  onClick={() => (paper ? desk.markRead(item.id) : desk.playClip(item.id, item.steps))}
                  className={`st-hand st-button min-w-[5.25rem] shrink-0 ${on ? "st-on" : ""}`}
                >
                  {paper ? "Read" : on ? "Stop" : done ? "Replay" : "Play"}
                </button>
              )}
            </div>
            {paper ? (done ? <Paper rows={item.rows} /> : null) : (
              <Lines lines={linesOf(item).filter((line) => done || desk.revealed[line.id])} empty="The transcript appears as the recording plays." />
            )}
          </li>
        );
      })}
    </ul>
  );
}
