const PLAY =
  "st-hand inline-flex min-h-[2.75rem] min-w-[5.5rem] items-center justify-center border border-[var(--st-ink)] px-3 text-sm active:translate-y-px";

const linesOf = (item) => item.steps.flatMap((s) => (s.cues ? s.cues.map((c) => c.line) : s.line ? [s.line] : []));

/** The three recordings: replay any, in any order, with a timed transcript each. */
export default function EvidenceList({ desk, evidence }) {
  return (
    <ul className="space-y-3">
      {evidence.map((item) => {
        const on = desk.clip === item.id;
        const lines = linesOf(item).filter((line) => desk.revealed[line.id]);
        return (
          <li key={item.id} id={`evidence-${item.id}`} className="space-y-2 border border-[var(--st-ink)] p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[1rem] leading-tight">{item.name}</h3>
                <p className="text-xs text-[var(--st-ink-soft)]">{item.origin}</p>
                {desk.heard[item.id] ? <p className="text-[10px] uppercase tracking-[0.18em]">Heard</p> : null}
              </div>
              <button
                type="button"
                aria-label={`${on ? "Stop" : "Play"} ${item.name}`}
                onClick={() => desk.playClip(item.id, item.steps)}
                className={`${PLAY} ${on ? "bg-[var(--st-ink)] text-[var(--st-surface)]" : "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]"}`}
              >
                {on ? "Stop" : desk.heard[item.id] ? "Replay" : "Play"}
              </button>
            </div>
            <div aria-live="polite" className="space-y-1 text-sm leading-relaxed">
              {lines.length === 0 ? (
                <p className="text-xs text-[var(--st-ink-soft)]">The transcript appears as the recording plays.</p>
              ) : (
                lines.map((line) => (
                  <p key={line.id}>
                    {line.who ? <strong>{line.who}: </strong> : null}
                    {line.text}
                  </p>
                ))
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}