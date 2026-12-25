import { useState } from "react";
import TapeButton from "@/components/sparetime/signalroom/TapeButton";
import { DIAL, heardAt, judgeTune, mixTune } from "@/lib/signal-case";

/** Step 1: turn the dial until the static gives way. */
export default function TuneStep({ desk, words, solved, onAnswer, onChange }) {
  const [place, setPlace] = useState(6);
  const turn = (next) => {
    const at = Math.min(DIAL, Math.max(0, next));
    setPlace(at);
    desk.setMix(mixTune(at));
    onChange();
  };
  return (
    <div className="space-y-4">
      <TapeButton desk={desk} id="tune" mix={mixTune(place)} label="Switch on the receiver" primary={!solved} />
      {solved ? null : (
        <>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Turn the dial down" disabled={place === 0} onClick={() => turn(place - 2)} className="st-hand st-button px-3"><span aria-hidden="true">&larr;</span></button>
            <input type="range" min={0} max={DIAL} value={place} aria-label="Tuning dial" aria-valuetext={words ? `${place}. ${heardAt(place)}` : String(place)} onChange={(event) => turn(Number(event.target.value))} className="st-hand block h-11 min-w-0 flex-1 accent-[var(--st-ink)]" />
            <button type="button" aria-label="Turn the dial up" disabled={place === DIAL} onClick={() => turn(place + 2)} className="st-hand st-button px-3"><span aria-hidden="true">&rarr;</span></button>
          </div>
          {words ? <p className="text-[15px]">{heardAt(place)}</p> : null}
          <button type="button" onClick={() => onAnswer(judgeTune(place))} className="st-hand st-button">This is the signal</button>
        </>
      )}
    </div>
  );
}
