import { useEffect, useRef, useState } from "react";
import DiceTable from "@/components/sparetime/dice/DiceTable";
import FiveCard from "@/components/sparetime/dice/FiveCard";
import GameSetup from "@/components/sparetime/dice/GameSetup";
import PigBoard from "@/components/sparetime/dice/PigBoard";
import { PointScores, PointSea } from "@/components/sparetime/dice/PointBoard";
import Tiles from "@/components/sparetime/dice/Tiles";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import { useThrow } from "@/hooks/useThrow";
import {
  GAMES, THROWS, boxNext, boxShut, boxThrow, computerMove, computersTurn, fiveKeep, fiveScore, fiveThrow, mayThrowBox, mayThrowFive, mayThrowOne, moveOn, pigKeep, pigThrow, playAgain, resultOf, startGame,
} from "@/lib/dice-games";
import { total } from "@/lib/dice-logic";
import { mayBurn, maySend, mustSend, pointThrow } from "@/lib/dice-point";
import { does, namesOf, statusOf } from "@/lib/dice-words";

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

/** One of the games: choosing who to play, or the table with its board. */
export default function Game({ id, all, onChange, sound }) {
  const game = all.playing[id];
  const [choosing, setChoosing] = useState(game === null);
  const rootRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    rootRef.current?.querySelector(choosing ? "h3" : "[data-main]")?.focus({ preventScroll: true });
  }, [choosing]);
  const choose = (open) => {
    moved.current = true;
    setChoosing(open);
  };
  return (
    <div ref={rootRef}>
      {choosing || !game ? (
        <GameSetup
          id={id} name={GAMES[id]} record={all.records[id]} last={game?.who} playing={Boolean(game && !game.over)}
          onStart={(who) => { onChange(startGame(all, id, who)); choose(false); }}
          onCancel={game ? () => choose(false) : undefined}
        />
      ) : <Play id={id} all={all} game={game} onChange={onChange} onChoose={() => choose(true)} sound={sound} />}
    </div>
  );
}

function Play({ id, all, game, onChange, onChoose, sound }) {
  const { throws, rolling, shown, start, settled } = useThrow(game);
  const names = namesOf(game);
  const computer = computersTurn(shown);
  const mainRef = useRef(null);
  const again = useRef(false);
  const [chosen, setChosen] = useState([]); // tiles picked in Shut the Box
  const [plan, setPlan] = useState({}); // what goes with the next throw at The Point
  const [landedAt, setLandedAt] = useState(null);
  const mine = !rolling && !computer && !game.over && !(id === "box" && game.done);
  const canThrow = mine && MAY_THROW[id](game);

  const move = (next, thrown = false) => {
    if (next === game) return;
    if (thrown) start();
    setChosen([]);
    setPlan({});
    onChange(moveOn(all, id, next));
  };
  const throwDice = (how = id === "point" ? plan : 2) => (canThrow ? move(THROW[id](game, how), true) : null);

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

  const table = (
    <DiceTable
      dice={diceOf[id](game)} kept={id === "five" ? game.kept : undefined} count={id === "pig" ? 1 : id === "five" ? 5 : game.dice?.length ?? 2}
      throws={throws} rolling={rolling} canThrow={canThrow} sound={sound} onThrow={() => throwDice()} onSettled={() => { settled(); setLandedAt(Date.now()); }}
      onKeep={id === "five" && mine && game.thrown < THROWS ? (index) => move(fiveKeep(game, index)) : undefined}
    >
      {over ? (
        <GameOverlay title={title} actions={[{ label: "Play again", onClick: () => { again.current = true; onChange(playAgain(all, id)); } }, { label: "Change game", onClick: onChoose }]}>
          {line ? <p className="text-[15px]">{line}</p> : null}
        </GameOverlay>
      ) : null}
    </DiceTable>
  );
  const status = <p role="status" className="min-h-[2.9em] text-center text-[16px] leading-snug">{rolling || over ? "" : statusOf(id, game, names)}</p>;
  const throwLabel = id === "five" && shown.thrown && !shown.over ? "Throw the rest" : id === "box" && oneDie ? "Throw two dice" : id === "pig" ? (shown.pot && !computer ? "Throw again" : "Throw") : "Throw";
  const buttons = over ? null : (
    <div className="flex flex-wrap justify-center gap-2">
      {id === "box" && mine && game.dice ? (
        <button ref={mainRef} data-main type="button" aria-disabled={off(picked === wanted)} onClick={() => (picked === wanted ? move(boxShut(game, chosen)) : null)} className="st-hand st-button st-button-primary min-w-[10rem]">
          {chosen.length ? `Shut ${chosen.join(" and ")}` : "Shut"}
        </button>
      ) : (
        <button ref={mainRef} data-main type="button" aria-disabled={off(canThrow)} onClick={() => throwDice()} className="st-hand st-button st-button-primary min-w-[10rem]">{throwLabel}</button>
      )}
      {oneDie && !(mine && game.dice) ? <button type="button" aria-disabled={off(canThrow)} onClick={() => throwDice(1)} className="st-hand st-button">Throw one</button> : null}
      {id === "pig" ? <button type="button" aria-disabled={off(mine && game.pot > 0)} onClick={() => (mine ? move(pigKeep(game)) : null)} className="st-hand st-button min-w-[7rem]">{shown.pot ? `Keep ${shown.pot}` : "Keep"}</button> : null}
    </div>
  );
  const change = over ? null : <div className="flex justify-center"><button type="button" onClick={onChoose} className="st-hand st-button st-button-quiet">Change game</button></div>;

  if (id === "point") {
    const send = mustSend(shown) || (maySend(shown) && plan.send);
    return (
      <div className="grid items-start gap-x-5 gap-y-4 window-wide:grid-cols-2 window-wide:grid-rows-[auto_1fr]">
        <PointSea game={shown} landedAt={rolling ? null : landedAt} />
        <div className="space-y-3 window-wide:col-start-2 window-wide:row-span-2 window-wide:row-start-1">
          {table}
          {status}
          {over ? null : (
            <div role="group" aria-label="Before you throw" className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={Boolean(send)} aria-disabled={off(mine && maySend(game))} onClick={() => (mine && maySend(game) ? setPlan({ ...plan, send: !plan.send }) : null)} className={`st-hand st-button whitespace-normal px-2 ${send ? "st-on" : ""}`}>
                {mustSend(shown) ? "A boat goes out" : "Send another boat"}
              </button>
              <button type="button" aria-pressed={Boolean(plan.flare)} aria-disabled={off(mine && mayBurn(game))} onClick={() => (mine && mayBurn(game) ? setPlan({ ...plan, flare: !plan.flare }) : null)} className={`st-hand st-button whitespace-normal px-2 ${plan.flare ? "st-on" : ""}`}>
                Burn a flare
              </button>
            </div>
          )}
          {buttons}
          {change}
        </div>
        <PointScores game={shown} names={names} />
      </div>
    );
  }
  if (id === "five") {
    return (
      <div className="grid items-start gap-5 window-wide:grid-cols-2">
        <div className="space-y-3">{table}{status}{buttons}{change}</div>
        <FiveCard game={shown} names={names} choosing={mine && Boolean(game.dice)} onScore={(box) => { move(fiveScore(game, box)); mainRef.current?.focus({ preventScroll: true }); }} />
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-[36rem] space-y-4">
      {id === "pig" ? <PigBoard game={shown} names={names} /> : null}
      {table}
      {status}
      {id === "box" ? <Tiles game={shown} names={names} chosen={chosen} choosing={mine && Boolean(game.dice)} onPick={pick} /> : null}
      {buttons}
      {change}
    </div>
  );
}
