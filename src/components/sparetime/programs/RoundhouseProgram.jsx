import { useState } from "react";
import Dark from "@/components/sparetime/blackout/Dark";
import Fight from "@/components/sparetime/roundhouse/Fight";
import Front from "@/components/sparetime/roundhouse/Front";
import Hall from "@/components/sparetime/roundhouse/Hall";
import HowToPlay from "@/components/sparetime/roundhouse/HowToPlay";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { findFighter } from "@/lib/roundhouse-engine";
import { ROUNDHOUSE_KEY, addResult, ladderFor, parseRecords, recordsText } from "@/lib/roundhouse-records";
import { readStoredString, writeStoredString } from "@/lib/storage";

const nameOf = (id) => findFighter(id).name;

/** Roundhouse: six fighters in an old engine shed, best of three on the turntable, against the computer or a friend. */
export default function RoundhouseProgram() {
  const closeProgram = useCloseProgram();
  const [records, setRecords] = useState(() => parseRecords(readStoredString(ROUNDHOUSE_KEY)));
  const [saved, setSaved] = useState(true);
  const [fight, setFight] = useState(null); // { ...choices, rung, number }; null on the start screen
  const [winner, setWinner] = useState(undefined); // undefined until the match ends; null for a draw

  const [inside, setInside] = useState(false); // whether you've gone in to choose
  const [arrived, setArrived] = useState(false); // it only lights up as you arrive once
  const [helping, setHelping] = useState(false);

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
  if (helping) content = <HowToPlay onDone={() => setHelping(false)} />;
  else if (!inside) {
    content = (
      <Front
        mode={records.choices.mode}
        runs={Object.values(records.fighters).reduce((sum, { runs }) => sum + runs, 0)}
        opening={!arrived}
        onGo={(mode) => {
          setArrived(true);
          setRecords({ ...records, choices: { ...records.choices, mode } });
          setInside(true);
        }}
        onHow={() => {
          setArrived(true);
          setHelping(true);
        }}
        onLeave={closeProgram}
      />
    );
  } else if (!fight) {
    content = (
      <Hall
        records={records}
        onBack={() => setInside(false)}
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
    const change = { label: "Back to the bays", onClick: leave };

    let result = null;
    if (winner === null) result = { title: "Nobody wins", actions: [again, change] };
    else if (winner !== undefined && mode === "friend") {
      result = { title: `Player ${winner ? "two" : "one"} wins`, text: `${nameOf(winner ? opponent : fighter)} takes the match.`, actions: [again, change] };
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
        stage={ladder ? `Fight ${rung + 1} of ${ladder.length}.` : null}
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
    <Dark name="Roundhouse" unkept={!saved}>{content}</Dark>
  );
}
