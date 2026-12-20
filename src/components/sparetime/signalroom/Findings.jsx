import { FINDINGS } from "@/lib/signal-room-script";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

const FEEDBACK = {
  studio:
    "Supported. The Studio B monitor and Channel Three carry the same phrase and the same dry click, twice, on the same key.",
  room: "Not supported. Nothing on Channel Three places the piano in a room. Compare the Studio B monitor with Channel Three again.",
  unknown:
    "Not yet. Two recordings can be compared directly: the Studio B monitor and Channel Three. Play one, then the other.",
};

/** Three findings, offered once all recordings are heard. Can be revised. */
export default function Findings({ unlocked, answer, onAnswer, onHear, onRecord }) {
  if (!unlocked) {
    return (
      <p className="text-sm text-[var(--st-ink-soft)]">
        Hear all three recordings to the end to enter a finding.
      </p>
    );
  }
  return (
    <section aria-labelledby="findings" className="space-y-3 border border-[var(--st-ink)] p-3">
      <h3 id="findings" className="font-display text-[1rem] leading-tight">
        Where did the piano on Channel Three come from?
      </h3>
      <div role="group" aria-label="Findings" className="space-y-2">
        {FINDINGS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={answer === f.id}
            onClick={() => onAnswer(f.id)}
            className={`${BTN} w-full justify-start text-left ${answer === f.id ? "bg-[var(--st-ink)] text-[var(--st-surface)] hover:bg-[var(--st-ink)]" : ""}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {answer ? (
        <div role="status" className="space-y-2 text-sm leading-relaxed">
          <p>{FEEDBACK[answer]}</p>
          {answer === "studio" ? (
            <button type="button" onClick={onRecord} className={BTN}>
              Record this correction in the station log
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onHear("studio")} className={BTN}>
                Hear Studio B monitor
              </button>
              <button type="button" onClick={() => onHear("line")} className={BTN}>
                Hear Channel Three
              </button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}