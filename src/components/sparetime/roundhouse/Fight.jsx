import { useRef } from "react";
import FightControls from "@/components/sparetime/roundhouse/FightControls";
import Girder, { Stopped } from "@/components/sparetime/roundhouse/Girder";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";
import { useRoundhouse } from "@/hooks/useRoundhouse";
import { ROUNDS_TO_WIN, findFighter } from "@/lib/roundhouse-engine";

/** One end of the beam: who it is and a lamp for each round they've won, then what they've left, and under it how near their special is. */
function End({ id, name, health, charge, wins, right }) {
  const { special } = findFighter(id);
  return (
    <div className="st-ring-end" data-right={right ? "true" : undefined}>
      <div className="st-ring-name">
        <span>{name}</span>
        <span className="st-ring-lamps" role="img" aria-label={`${wins} of ${ROUNDS_TO_WIN} rounds won`}>{Array.from({ length: ROUNDS_TO_WIN }, (_, i) => <i key={i} data-on={i < wins ? "true" : undefined} />)}</span>
      </div>
      <div role="meter" aria-label={`${name} health`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={health} className="st-well st-ring-health" style={{ "--left": `${health}%` }}><i /><b /></div>
      <div role="meter" aria-label={`${name}, ${special.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={charge} className="st-well st-ring-charge" data-ready={charge === 100 ? "true" : undefined}><b style={{ width: `${charge}%` }} /></div>
    </div>
  );
}

function announce({ phase, round, winner, roundWinner }, names) {
  if (phase === "intro") return `Round ${["one", "two", "three", "four", "five"][round - 1]}`;
  if (phase === "outro") return roundWinner === null ? "Nobody’s round" : `${names[roundWinner]}’s round`;
  if (phase === "over") return winner === null ? "Nobody wins" : `${names[winner]} wins`;
  return "";
}

/** One match, on the turntable. `result` is what the girder says and offers once it ends. */
export default function Fight({ fighter, opponent, level, stage, onOver, result, onQuit }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const size = useSize(boxRef);
  const game = useRoundhouse({ fighter, opponent, level, still: reduceMotion, size, onOver });
  const { ui, paused } = game;
  const over = ui.phase === "over";
  useEscape(() => (over ? onQuit() : paused ? game.resume() : game.pause()));
  const pair = (text) => text.split(",").map(Number);
  const [health, charge, wins] = [ui.health, ui.charge, ui.wins].map(pair);
  const names = [fighter, opponent].map((id) => findFighter(id).name);
  if (names[0] === names[1]) names.splice(0, 2, `White ${names[0]}`, `Black ${names[1]}`);
  const touching = window.matchMedia("(pointer: coarse)").matches;
  const friend = !level;
  const stopped = (paused && !over) || (over && result);

  return (
    <section aria-label={`${names[0]} against ${names[1]}`} className="st-ring">
      <Girder edge={false} className="st-ring-beam">
        <End id={fighter} name={names[0]} health={health[0]} charge={charge[0]} wins={wins[0]} />
        <button type="button" aria-label={paused ? "Carry on" : "Stop"} aria-disabled={over || undefined} onClick={() => (over ? null : paused ? game.resume() : game.pause())} className="st-hand st-fuse st-ring-clock">
          <b><span className="sr-only">Seconds left: </span>{ui.seconds}</b>
          <span aria-hidden="true" data-off={stopped ? "true" : undefined}><i /><i /></span>
        </button>
        <End id={opponent} name={names[1]} health={health[1]} charge={charge[1]} wins={wins[1]} right />
      </Girder>
      <div ref={boxRef} className="st-ring-picture">
        <canvas ref={game.canvasRef} role="img" aria-label={`${names[0]} in white against ${names[1]} in black`} />
        <p role="status" className="st-ring-says">{over && result ? "" : announce(ui, names)}{ui.phase === "intro" && stage && !over ? <span>{stage}</span> : null}</p>
      </div>
      {stopped ? null : <FightControls game={game} disabled={over} fighter={fighter} opponent={opponent} friend={friend} touching={touching} ready={charge.map((one) => one === 100)} />}
      {paused && !over ? <Stopped title="Stopped" text={stage ?? `${names[0]} against ${names[1]}.`} actions={[{ label: "Carry on", onClick: game.resume }, { label: "Back to the bays", onClick: onQuit }]} /> : null}
      {over && result ? <Stopped title={result.title} text={result.text} actions={result.actions} /> : null}
    </section>
  );
}
