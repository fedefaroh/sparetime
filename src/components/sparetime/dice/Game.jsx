import { useEffect, useRef, useState } from "react";
import DiceTable from "@/components/sparetime/dice/DiceTable";
import FiveCard from "@/components/sparetime/dice/FiveCard";
import PegBoard from "@/components/sparetime/dice/PegBoard";
import Says from "@/components/sparetime/dice/Says";
import Scores from "@/components/sparetime/dice/Scores";
import Sea from "@/components/sparetime/dice/Sea";
import Tiles from "@/components/sparetime/dice/Tiles";
import { useThrow } from "@/hooks/useThrow";
import {
  THROWS, boxNext, boxShut, boxThrow, computerMove, computersTurn, fiveKeep, fiveScore, fiveThrow, mayThrowBox, mayThrowFive, mayThrowOne, moveOn, pigKeep, pigThrow, playAgain, resultOf,
} from "@/lib/dice-games";
import { total } from "@/lib/dice-logic";
import { mayBurn, maySend, mustSend, pointThrow } from "@/lib/dice-point";
import { GOALS, does, namesOf, statusOf } from "@/lib/dice-words";

const COMPUTER_DELAY = 750; // ms before each thing the computer does, so it can be followed
const READ_DELAY = 1900; // ms to read how a turn ended
const THROW = { pig: (game) => pigThrow(game), box: (game, count) => boxThrow(game, count), five: (game) => fiveThrow(game), point: (game, plan) => pointThrow(game, plan) };
const MAY_THROW = { pig: (game) => !game.over, box: mayThrowBox, five: mayThrowFive, point: (game) => !game.over };
const diceOf = { pig: ({ die }) => (die ? [die] : null), box: ({ dice }) => dice, five: ({ dice }) => dice, point: ({ dice }) => dice };

function endOf(id, game, names) {
  const { scores, winner } = resultOf(id, game);
  if (scores.length === 1) {
    if (id === "pig") return [`100 in ${game.turns} ${game.turns === 1 ? "turn" : "turns"}`, ""];
    if (id === "box") return [scores[0] ? `${scores[0]} left` : "You shut the box", ""];
    return [`${scores[0]} points`, ""];
  }
  const line = names.map((name, index) => `${name} ${scores[index]}`).join(" · ");
  return [winner === null ? "A draw" : does(names[winner], "win", "wins"), line];
}

/** One of the games, being played. */
export default function Game({ plan, part, place, id, all, game, onChange, onChoose }) {
  const { throws, rolling, shown, start, settled } = useThrow(game);
  const names = namesOf(game);
  const computer = computersTurn(shown);
  const mainRef = useRef(null);
  const again = useRef(false);
  const [chosen, setChosen] = useState([]); // tiles picked in Shut the Box
  const [plans, setPlans] = useState({}); // what goes with the next throw at The Point
  const [landedAt, setLandedAt] = useState(null);
  const mine = !rolling && !computer && !game.over && !(id === "box" && game.done);
  const canThrow = mine && MAY_THROW[id](game);

  const move = (next, thrown = false) => {
    if (next === game) return;
    if (thrown) start();
    setChosen([]);
    setPlans({});
    onChange(moveOn(all, id, next));
  };
  const throwDice = (how = id === "point" ? plans : 2) => (canThrow ? move(THROW[id](game, how), true) : null);

  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });
  const passing = id === "box" && game.done && !game.over;
  const waiting = !rolling && !game.over && (passing || computersTurn(game));
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => {
      if (passing) {
        latest.current(boxNext(game));
        return;
      }
      const next = computerMove(id, game);
      latest.current(next.game, next.thrown);
    }, passing || (id === "point" && game.last && game.last.seat !== game.turn) ? READ_DELAY : COMPUTER_DELAY);
    return () => clearTimeout(timer);
  }, [id, game, waiting, passing]);

  const over = shown.over && !rolling;
  useEffect(() => {
    if (over || !again.current) return;
    again.current = false;
    mainRef.current?.focus({ preventScroll: true });
  }, [over]);

  const off = (yes) => (yes ? undefined : true);
  const [title, line] = over ? endOf(id, game, names) : [];
  const oneDie = id === "box" && mayThrowOne(shown) && !shown.done;
  const picked = total(chosen);
  const wanted = id === "box" && shown.dice ? total(shown.dice) : null;
  const pick = (tile) => setChosen(chosen.includes(tile) ? chosen.filter((one) => one !== tile) : [...chosen, tile].sort());

  const wide = plan.shape === "wide", [mainAt, ...rest] = plan.keys, key = (at, label, props) => <div className="st-bench-keys" data-fill style={place(at)}><button type="button" className="st-hand st-button" {...props}>{label}</button></div>;
  const mayShut = id === "box" && mine && game.dice, send = id === "point" && (mustSend(shown) || (maySend(shown) && plans.send));
  const main = over ? ["Play again", true, () => { again.current = true; onChange(playAgain(all, id)); }]
    : mayShut ? [chosen.length ? `Shut ${chosen.join(" and ")}` : "Shut", picked === wanted, () => move(boxShut(game, chosen))]
    : [id === "five" && shown.thrown ? (wide ? "Throw the rest" : "Throw rest") : id === "box" && oneDie ? (wide ? "Throw two dice" : "Throw two") : id === "pig" && shown.pot && !computer ? "Throw again" : "Throw", canThrow, () => throwDice()];
  return (
    <>
      {id === "point" ? <Sea plan={plan} part={part} place={place} game={shown} rolling={rolling} landedAt={landedAt} /> : null}
      <DiceTable
        plan={plan} part={part} place={place} dice={diceOf[id](game)} kept={id === "five" ? game.kept : undefined} count={id === "pig" ? 1 : id === "five" ? 5 : game.dice?.length ?? 2}
        throws={throws} rolling={rolling} canThrow={canThrow} onThrow={() => throwDice()} onSettled={() => { settled(); setLandedAt(performance.now()); }}
        onKeep={id === "five" && mine && game.thrown < THROWS ? (index) => move(fiveKeep(game, index)) : undefined}
      />
      {id === "box" ? <Tiles plan={plan} place={place} game={shown} chosen={chosen} choosing={Boolean(mayShut)} onPick={pick} /> : null}
      <Says plan={plan} place={place} big={over ? title : null} small={over ? line : rolling ? "" : statusOf(id, game, names)} />
      {plan.record ? <p className="st-dice-best" style={place(plan.record)}>{all.records[id].best === null ? "No best yet." : GOALS[id](all.records[id].best)}</p> : null}
      {id === "pig" ? <PegBoard plan={plan} part={part} place={place} game={shown} names={names} /> : null}
      {id === "five" ? <FiveCard plan={plan} place={place} game={shown} names={names} choosing={mine && Boolean(game.dice)} onScore={(box) => { move(fiveScore(game, box)); mainRef.current?.focus({ preventScroll: true }); }} /> : null}
      {id === "point" || id === "box" ? <Scores id={id} plan={plan} place={place} game={shown} names={names} /> : null}
      <div className="st-bench-keys" data-fill style={place(mainAt)}><button ref={mainRef} data-main type="button" data-ready={main[1] || undefined} aria-disabled={off(main[1])} onClick={() => (main[1] ? main[2]() : null)} className="st-hand st-button">{main[0]}</button></div>
      {id === "pig" ? key(rest[0], shown.pot && !over ? `Keep ${shown.pot}` : "Keep", { "aria-disabled": off(mine && game.pot > 0), onClick: () => (mine ? move(pigKeep(game)) : null) }) : null}
      {id === "box" ? key(rest[0], wide ? "Throw one" : "One die", { "aria-label": "Throw one die", "aria-disabled": off(oneDie && canThrow && !over), onClick: () => (oneDie && canThrow ? throwDice(1) : null) }) : null}
      {id === "point" ? key(rest[0], mustSend(shown) && !over ? (wide ? "A boat goes" : "A boat") : wide ? "Send a boat" : "Send", { "aria-label": mustSend(shown) ? "A boat goes out" : "Send another boat", "aria-pressed": Boolean(send && !over), "aria-disabled": off(mine && maySend(game)), onClick: () => (mine && maySend(game) ? setPlans({ ...plans, send: !plans.send }) : null) }) : null}
      {id === "point" ? key(rest[1], wide ? "Burn a flare" : "Flare", { "aria-label": "Burn a flare", "aria-pressed": Boolean(plans.flare), "aria-disabled": off(mine && mayBurn(game)), onClick: () => (mine && mayBurn(game) ? setPlans({ ...plans, flare: !plans.flare }) : null) }) : null}
      {key(rest.at(-1), wide ? "New game" : "New", { "aria-label": "New game", "data-lid-key": "", onClick: onChoose })}
    </>
  );
}
