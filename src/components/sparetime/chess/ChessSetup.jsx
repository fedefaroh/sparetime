import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { LEVELS, LEVEL_NAMES, other } from "@/lib/chess-logic";
import { recordLine } from "@/lib/chess-records";

/** The choices before a game: who to play, how strong, and which side. Starts on the last game's choices. */
export default function ChessSetup({ last, playing, records, onStart, onCancel }) {
  const [against, setAgainst] = useState(playing && !last ? "friend" : "computer");
  const [level, setLevel] = useState(last?.level ?? "easy");
  const [side, setSide] = useState(last ? other(last.side) : "w");

  return (
    <section aria-label="New game" className="w-full max-w-[22rem] space-y-5">
      <Choice label="Play against" options={[["computer", "Computer"], ["friend", "A friend"]]} value={against} onChange={setAgainst} />
      {against === "computer" ? (
        <>
          <Choice label="Level" options={LEVELS.map((id) => [id, LEVEL_NAMES[id]])} value={level} onChange={setLevel} />
          <p className="text-[15px] text-[var(--st-ink-soft)]">{recordLine(records, level)}</p>
          <Choice label="You play" options={[["w", "White"], ["b", "Black"]]} value={side} onChange={setSide} />
        </>
      ) : (
        <p className="text-[15px] text-[var(--st-ink-soft)]">Take turns on this screen.</p>
      )}
      {playing ? <p className="text-sm">Starting a new game ends the one you&apos;re playing, without counting it.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onStart(against === "computer" ? { side: other(side), level } : null)} className="st-hand st-button st-button-primary">Start game</button>
        {onCancel ? <button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Cancel"}</button> : null}
      </div>
    </section>
  );
}
