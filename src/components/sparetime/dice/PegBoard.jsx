import { useCallback, useEffect, useMemo, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { createPegs } from "@/lib/peg-board";

const WALK = 420; // ms a peg takes to get where it's going

/** Pig, kept on a peg board. The back peg stands on what's been kept, and the front one walks ahead with what this turn has made. */
export default function PegBoard({ plan, part, place, game, names }) {
  const { reduceMotion } = useSparetime(), { tally: board, scale } = plan;
  const pegs = useMemo(() => createPegs(board.w, board.h, names.length, part), [board.w, board.h, names.length, part]);
  const goal = names.flatMap((_, player) => [game.scores[player], game.scores[player] + (game.turn === player && !game.over ? game.pot : 0)]).join();
  const was = useRef(null); // where each peg set out from, and when
  const paint = useCallback((target, now) => {
    const to = goal.split(",").map(Number), before = was.current;
    if (!before || before.to.length !== to.length) was.current = { goal, from: to, to, at: -WALK };
    else if (before.goal !== goal) was.current = { goal, from: before.now ?? before.to, to, at: now };
    const { from, at } = was.current, t = reduceMotion ? 1 : Math.min(1, (now - at) / WALK), ease = t * t * (3 - 2 * t);
    was.current.now = to.map((value, i) => from[i] + (value - from[i]) * ease);
    pegs.paint(target, was.current.now.map((value, i) => ({ player: i >> 1, at: value, up: from[i] === to[i] ? 0 : Math.sin(t * Math.PI) * 7 })));
    return t < 1;
  }, [pegs, goal, reduceMotion]);
  useEffect(() => () => { was.current = null; }, []);
  return (
    <ul aria-label="The board" className="st-pegs" style={place(board)}>
      <Picture box={board} scale={scale} paint={paint} still={reduceMotion} />
      {pegs.plan.rows === 4 ? names.flatMap((name, player) => [25, 50, 75, 100].map((n) => { const { x, y } = pegs.plan.hole(player, n); return <i key={`${name} ${n}`} aria-hidden="true" style={{ left: (x + 1) * scale, top: (y + 4) * scale }}>{n}</i>; })) : null}
      {names.map((name, player) => {
        const turn = game.turn === player && !game.over, { x, y, w, h } = pegs.plan.track(player);
        return (
          <li key={name} aria-current={turn || undefined} style={{ left: x * scale, top: y * scale, width: w * scale, height: h * scale }}>
            <span><Cut>{names.length === 1 ? `${game.turns} ${game.turns === 1 ? "turn" : "turns"}` : name}</Cut></span>
            <b><Cut>{game.scores[player]}</Cut>{turn && game.pot ? <small><Cut>{`+ ${game.pot}`}</Cut></small> : null}</b>
          </li>
        );
      })}
    </ul>
  );
}
