import { useCallback } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import { total } from "@/lib/dice-logic";
import { HARBOUR, paintHarbour } from "@/lib/harbour";

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;

function Harbour({ w, scale, boats, flares }) {
  const paint = useCallback((target) => { paintHarbour(target, w, boats, flares); return false; }, [w, boats, flares]);
  return <Picture box={{ w, h: HARBOUR.h }} scale={scale} paint={paint} still />;
}

/** What each player has, cut into the board beside the well: the boats at The Point, or what was left open in Shut the Box. */
export default function Scores({ id, plan, place, game, names }) {
  const wide = plan.shape === "wide", point = id === "point";
  return (
    <ul aria-label="Scores" className="st-dice-scores" data-many={names.length} style={place(plan.tally)}>
      {names.map((name, index) => {
        const turn = game.turn === index && !game.over, score = point ? game.scores[index] : game.scores[index] ?? (turn ? total(game.open) : "–");
        const small = point ? `${some(game.fleets[index], "boat", "boats")}, ${some(game.flares[index], "flare", "flares")}` : game.scores[index] === null ? (turn ? "still open" : "to come") : "left open";
        return (
          <li key={name} aria-current={turn || undefined}>
            <span><Cut>{name}</Cut><small>{small}</small></span><b><Cut>{score}</Cut></b>
            {point && wide ? <Harbour w={plan.board.w - 20} scale={plan.scale} boats={game.fleets[index]} flares={game.flares[index]} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
