import { UNTOUCHED, cluesAt, mixClean } from "@/lib/signal-case";

const CLEANED = mixClean({ ...UNTOUCHED, hum: 6, hiss: 5, voices: 7 });
const TAPE = { piano: ["clean", CLEANED], room: ["room"], clicks: ["cut"], time: ["cut"] };

/** What has been found so far, each with its recording to hear again. */
export default function Notebook({ step, desk }) {
  const clues = cluesAt(step);
  return (
    <section aria-labelledby="notebook-title" className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
      <h3 id="notebook-title" className="text-[1rem] font-semibold">Notebook</h3>
      {clues.length === 0 ? <p className="text-[15px] text-[var(--st-ink-soft)]">What you find is written here.</p> : null}
      <ul className="space-y-3">
        {clues.map(({ id, name, text }) => {
          const [tape, mix] = TAPE[id] ?? [];
          const on = tape && desk.tape === tape;
          return (
            <li key={id} className="flex items-start gap-3">
              <p className="min-w-0 flex-1 text-[15px] leading-relaxed"><span className="font-semibold">{name}.</span> {text}</p>
              {tape ? (
                <button type="button" aria-label={`${on ? "Stop" : "Hear"} ${name}`} onClick={() => desk.toggle(tape, mix)} className={`st-hand st-button shrink-0 ${on ? "st-on" : ""}`}>{on ? "Stop" : "Hear"}</button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
