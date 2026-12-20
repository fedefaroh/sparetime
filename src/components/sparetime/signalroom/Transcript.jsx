import { LINES, TRANSCRIPT_ORDER } from "@/lib/signal-room-script";

/** Transcript for the selected channel: a line appears once its audio begins. */
export default function Transcript({ channel, revealed }) {
  const lines = TRANSCRIPT_ORDER[channel].filter((id) => revealed[id]).map((id) => LINES[id]);
  return (
    <section aria-labelledby="signal-transcript" className="space-y-2">
      <h3 id="signal-transcript" className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
        Transcript
      </h3>
      <div aria-live="polite" className="space-y-2 text-sm leading-relaxed">
        {lines.length === 0 ? (
          <p className="text-[var(--st-ink-soft)]">Press Play. The transcript appears here as the excerpt plays.</p>
        ) : (
          lines.map((line) => (
            <p key={line.id}>
              {line.who ? <strong>{line.who}: </strong> : null}
              {line.text}
            </p>
          ))
        )}
      </div>
    </section>
  );
}