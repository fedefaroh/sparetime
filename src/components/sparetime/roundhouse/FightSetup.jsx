import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import FighterPicker from "@/components/sparetime/roundhouse/FighterPicker";
import HowToPlay from "@/components/sparetime/roundhouse/HowToPlay";
import { LEVELS } from "@/lib/roundhouse-computer";
import { MODES } from "@/lib/roundhouse-records";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** The start screen: who to fight, how hard, and with whom. */
export default function FightSetup({ records, onStart }) {
  const [choices, setChoices] = useState(records.choices);
  const [helping, setHelping] = useState(false);
  const set = (key) => (value) => setChoices((current) => ({ ...current, [key]: value }));
  const { mode, level, fighter, opponent } = choices;
  const { wins, losses, runs } = records.fighters[fighter];

  if (helping) return <HowToPlay onDone={() => setHelping(false)} />;
  return (
    <section aria-label="New fight" className="mx-auto w-full max-w-[42rem] space-y-5">
      <Choice label="Fight" options={Object.entries(MODES)} value={mode} onChange={set("mode")} />
      {mode === "friend" ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">You both play on one keyboard, so this needs a computer.</p>
      ) : (
        <Choice label="Level" options={Object.entries(LEVELS)} value={level} onChange={set("level")} />
      )}
      <FighterPicker label={mode === "friend" ? "Player 1" : "Your fighter"} side={0} value={fighter} onChange={set("fighter")} />
      {mode === "ladder" ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">You fight the other five one after another. Lose, and you can try that fight again.</p>
      ) : (
        <FighterPicker label={mode === "friend" ? "Player 2" : "Opponent"} side={1} value={opponent} onChange={set("opponent")} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onStart(choices)} className="st-hand st-button st-button-primary min-w-[7rem]">Fight</button>
        <button type="button" onClick={() => setHelping(true)} className="st-hand st-button">How to play</button>
      </div>
      <p className="text-sm text-[var(--st-ink-soft)]">
        Record against the computer: {plural(wins, "win", "wins")}, {plural(losses, "loss", "losses")}
        {runs ? `, five in a row ${plural(runs, "time", "times")}` : ""}
      </p>
    </section>
  );
}
