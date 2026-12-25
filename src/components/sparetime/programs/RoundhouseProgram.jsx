import { useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Fight from "@/components/sparetime/roundhouse/Fight";
import FightSetup from "@/components/sparetime/roundhouse/FightSetup";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { findFighter } from "@/lib/roundhouse-engine";
import { ROUNDHOUSE_KEY, addResult, ladderFor, parseRecords, recordsText } from "@/lib/roundhouse-records";
import { readStoredString, writeStoredString } from "@/lib/storage";

const nameOf = (id) => findFighter(id).name;

/** Roundhouse: six fighters, best of three, against the computer or a friend. */
export default function RoundhouseProgram() {
  const closeProgram = useCloseProgram();
  const [records, setRecords] = useState(() => parseRecords(readStoredString(ROUNDHOUSE_KEY)));
  const [saved, setSaved] = useState(true);
  const [fight, setFight] = useState(null); // { ...choices, rung, number }; null on the start screen
  const [winner, setWinner] = useState(undefined); // undefined until the match ends; null for a draw

  const update = (next) => {
    setRecords(next);
    setSaved(writeStoredString(ROUNDHOUSE_KEY, recordsText(next)));
  };
  const begin = (next) => {
    setWinner(undefined);
    setFight((current) => ({ ...next, number: (current?.number ?? 0) + 1 }));
  };
  const leave = () => setFight(null);

  let content;
  if (!fight) {
    content = (
      <FightSetup
        records={records}
        onStart={(choices) => {
          update({ ...records, choices });
          begin({ ...choices, rung: 0 });
        }}
      />
    );
  } else {
    const { mode, level, fighter, rung } = fight;
    const ladder = mode === "ladder" ? ladderFor(fighter) : null;
    const opponent = ladder ? ladder[rung] : fight.opponent;
    const lastRung = Boolean(ladder) && rung === ladder.length - 1;
    const again = { label: "Fight again", onClick: () => begin(fight) };
    const change = { label: "Change fighters", onClick: leave };

    let result = null;
    if (winner === null) result = { title: "Drawn match", actions: [again, change] };
    else if (winner !== undefined && mode === "friend") {
      result = { title: `Player ${winner + 1} wins`, text: `${nameOf(winner ? opponent : fighter)} takes the match.`, actions: [again, change] };
    } else if (winner === 1) result = { title: "You lose", text: `${nameOf(opponent)} takes the match.`, actions: [{ ...again, label: "Try again" }, change] };
    else if (winner === 0 && lastRung) result = { title: "Five in a row", text: `${nameOf(fighter)} beat all five.`, actions: [{ label: "Start again", onClick: () => begin({ ...fight, rung: 0 }) }, change] };
    else if (winner === 0 && ladder) result = { title: "You win", text: `Next is ${nameOf(ladder[rung + 1])}. ${ladder.length - rung - 1} to go.`, actions: [{ label: "Next fight", onClick: () => begin({ ...fight, rung: rung + 1 }) }, change] };
    else if (winner === 0) result = { title: "You win", text: `${nameOf(fighter)} takes the match.`, actions: [again, change] };

    content = (
      <Fight
        key={fight.number}
        fighter={fighter}
        opponent={opponent}
        level={mode === "friend" ? null : level}
        stage={ladder ? `Fight ${rung + 1} of ${ladder.length}` : null}
        onOver={(side) => {
          setWinner(side);
          if (mode !== "friend") update(addResult(records, fighter, side, side === 0 && lastRung));
        }}
        result={result}
        onQuit={leave}
      />
    );
  }

  return (
    <ProgramWindow title="Roundhouse" onClose={closeProgram} desktopWidth="58rem">
      {content}
      {saved ? null : <p role="alert" className="mt-3 text-center text-sm">Your record could not be saved on this device. It stays only while Roundhouse is open.</p>}
    </ProgramWindow>
  );
}
