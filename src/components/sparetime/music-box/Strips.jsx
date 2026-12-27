import { TEETH, stepsOf } from "@/lib/music-box";
import { LID } from "@/lib/music-box-tunes";
import { MOST_STRIPS, titleOf } from "@/lib/music-box-saved";

function Card({ strip, line, onOpen }) {
  const steps = Math.max(48, stepsOf(strip));
  return (
    <button type="button" onClick={() => onOpen(strip.id)} className="st-hand st-strip-card">
      <svg viewBox={`0 0 ${steps} ${TEETH + 2}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={strip.holes.map((hole) => `M${Math.floor(hole / TEETH) + 0.1} ${TEETH - (hole % TEETH) + 0.05}h.8v.9h-.8z`).join("")} fill="#171717" />
        {steps > stepsOf(strip) ? <path d={`M${stepsOf(strip)} 0H${steps}V${TEETH + 2}H${stepsOf(strip)}z`} fill="#c4c4c4" /> : null}
      </svg>
      <span className="block px-3 py-2">
        <span className="block font-semibold leading-snug">{titleOf(strip)}</span>
        <span className="block text-sm text-[var(--st-ink-soft)]">{line}</span>
      </span>
    </button>
  );
}

/** The strips somebody has punched, and the ones that came in the lid. */
export default function Strips({ strips, onOpen, onNew }) {
  const full = strips.length >= MOST_STRIPS;
  return (
    <div className="space-y-7">
      <section aria-label="Your strips" className="space-y-3">
        <h3 className="font-display text-[1.25rem] leading-tight">Your strips</h3>
        <p className="text-[15px]">{full ? `The drawer holds ${MOST_STRIPS}. Throw one away to make room.` : strips.length ? "Start a clean strip, or open one you’ve punched." : "Punch holes in a strip of paper, turn the crank, and hear your tune. Start a clean strip, or copy one from the lid and change it."}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-disabled={full || undefined} onClick={() => onNew(4)} className="st-hand st-button st-button-primary">New strip, in fours</button>
          <button type="button" aria-disabled={full || undefined} onClick={() => onNew(3)} className="st-hand st-button">New strip, in threes</button>
        </div>
        {strips.length ? <ul className="grid grid-cols-1 gap-3 window-wide:grid-cols-2">{strips.map((strip) => <li key={strip.id}><Card strip={strip} line={`${strip.bars} bars, in ${strip.beats === 3 ? "threes" : "fours"}`} onOpen={onOpen} /></li>)}</ul> : null}
      </section>
      <section aria-label="In the lid" className="space-y-3">
        <h3 className="font-display text-[1.25rem] leading-tight">In the lid</h3>
        <ul className="grid grid-cols-1 gap-3 window-wide:grid-cols-2">{LID.map((strip) => <li key={strip.id}><Card strip={strip} line={strip.by} onOpen={onOpen} /></li>)}</ul>
      </section>
    </div>
  );
}
