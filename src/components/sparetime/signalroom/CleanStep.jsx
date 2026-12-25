import { useState } from "react";
import TapeButton from "@/components/sparetime/signalroom/TapeButton";
import { FILTERS, MOST, UNTOUCHED, judgeClean, mixClean } from "@/lib/signal-case";
import { TAPES } from "@/lib/signal-tapes";

/** Step 2: take out the noise, but not so much that the tape goes with it. */
export default function CleanStep({ desk, words, solved, onAnswer, onChange }) {
  const [taken, setTaken] = useState(UNTOUCHED);
  const change = (id, value) => {
    const next = { ...taken, [id]: value };
    setTaken(next);
    desk.setMix(mixClean(next));
    onChange();
  };
  return (
    <div className="space-y-4">
      <TapeButton desk={desk} id="clean" mix={mixClean(taken)} label="Play the tape" words={words && TAPES.clean.words} primary={!solved} />
      <div className="space-y-1">
        {FILTERS.map(({ id, name }) => (
          <label key={id} className="flex min-h-[var(--st-touch)] items-center gap-3 text-[15px]">
            <span className="w-14 shrink-0">{name}</span>
            <input type="range" min={0} max={MOST} value={taken[id]} disabled={solved} aria-label={`${name}, how much to take out`} onChange={(event) => change(id, Number(event.target.value))} className="st-hand h-11 min-w-0 flex-1 accent-[var(--st-ink)]" />
            <span aria-hidden="true" className="w-6 shrink-0 text-right tabular-nums">{taken[id]}</span>
          </label>
        ))}
      </div>
      {solved ? null : <button type="button" onClick={() => onAnswer(judgeClean(taken))} className="st-hand st-button">That&rsquo;s clear</button>}
    </div>
  );
}
