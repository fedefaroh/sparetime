import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { LEVELS } from "@/lib/cards-eights";

/** What a game against the computer is, and how hard it should be. */
export default function Setup({ name, rules, record, level: last, playing, onStart, onCancel }) {
  const [level, setLevel] = useState(last ?? "easy");
  return (
    <section aria-label={`Start ${name}`} className="mx-auto w-full max-w-[32rem] space-y-5">
      <div className="space-y-2">
        <h3 className="font-display text-[1.5rem] leading-tight">{name}</h3>
        {rules.map((text) => <p key={text} className="text-[15px]">{text}</p>)}
      </div>
      <Choice label="The computer" options={Object.entries(LEVELS)} value={level} onChange={setLevel} />
      {record.won + record.lost ? <p className="text-[15px] text-[var(--st-ink-soft)]">{`Against the computer: ${record.won} won, ${record.lost} lost.`}</p> : null}
      {playing ? <p className="text-sm">Starting a new game ends the one you&apos;re playing.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onStart(level)} className="st-hand st-button st-button-primary">Deal</button>
        {onCancel ? <button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Cancel"}</button> : null}
      </div>
    </section>
  );
}
