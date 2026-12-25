import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { LEVELS } from "@/lib/ttt-logic";

/** Who to play. Starts on the last opponent; `playing` warns that a round would end. */
export default function TicTacToeSetup({ last, playing, onStart, onCancel }) {
  const [against, setAgainst] = useState(last === "friend" ? "friend" : "computer");
  const [level, setLevel] = useState(last && last !== "friend" ? last : "easy");

  return (
    <section aria-label="Choose a game" className="w-full max-w-[22rem] space-y-5">
      <Choice label="Play against" options={[["computer", "Computer"], ["friend", "A friend"]]} value={against} onChange={setAgainst} />
      {against === "computer" ? <Choice label="Level" options={Object.entries(LEVELS)} value={level} onChange={setLevel} /> : null}
      <p className="text-[15px] text-[var(--st-ink-soft)]">
        {against === "computer" ? "You are X. You go first, then take turns starting." : "Take turns on this screen. X goes first, then you take turns starting."}
      </p>
      {playing ? <p className="text-sm">Starting a new game ends the round you&apos;re playing.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onStart(against === "computer" ? level : "friend")} className="st-hand st-button st-button-primary">Start game</button>
        {onCancel ? <button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Cancel"}</button> : null}
      </div>
    </section>
  );
}
