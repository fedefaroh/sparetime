import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Cut from "@/components/sparetime/home/Cut";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import Pane from "@/components/sparetime/tictactoe/Pane";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { lineSound, pencilSound, wipeSound } from "@/lib/game-sounds";
import { WAITING, drawShelter, planShelter } from "@/lib/shelter-room";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { keySound } from "@/lib/system-sounds";
import {
  LEVELS, SQUARE_NAMES, TTT_KEY, againstComputer, boardOf, chooseOpponent, chooseSquare, computerToMove, evaluate, newGame, newRound, parseGame, play, resetScore, saveText, scoreOf, turnOf,
} from "@/lib/ttt-logic";

const ANSWER_DELAY = 750; // ms: your own mark is finished, and there's a moment to think
const LINE_DELAY = 900; // ms: long enough to see the line go through, before the glass can be wiped with a press
const NAMES = { ...LEVELS, friend: "A friend" };

function statusText(computer, turn, winner, draw) {
  if (draw) return "Draw";
  if (computer) {
    if (winner) return winner === "X" ? "You win" : "The computer wins";
    return turn === "X" ? "Your turn" : "The computer is thinking";
  }
  return winner ? `${winner} wins` : `${turn}’s turn`;
}
const SHORT = { "The computer is thinking": "Thinking", "The computer wins": "It wins" };
const never = () => () => {};

/**
 * Tic-Tac-Toe against the computer or a friend on one device, drawn with a finger on the misted window of the valley's bus
 * shelter. Where everything stands is in shelter-room.js, the glass in misted-pane.js and the rules in ttt-logic.js. The
 * server can't know the saved round, so it fills in on the device.
 */
export default function TicTacToeProgram() {
  const closeProgram = useCloseProgram();
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  const [against, setAgainst] = useState(() => (typeof window === "undefined" ? "easy" : parseGame(readStoredString(TTT_KEY))?.opponent ?? "easy"));
  const draw = useCallback((plan, part) => drawShelter(plan, part, against), [against]);
  return (
    <Room programId="tic-tac-toe" title="Tic-Tac-Toe" planOf={planShelter} draw={draw} foot={false} onClose={closeProgram}>
      {({ plan, place, part }) => (onDevice ? <Shelter plan={plan} place={place} part={part} onAgainst={setAgainst} /> : null)}
    </Room>
  );
}

/** The round. It and the scores are saved after each move. */
function Shelter({ plan, place, part, onAgainst }) {
  const [game, setGame] = useState(() => parseGame(readStoredString(TTT_KEY)) ?? newGame());
  const [saved, setSaved] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [bus, setBus] = useState(0);
  const [settled, setSettled] = useState(null); // the finished round whose line has been seen
  const shelterRef = useRef(null);

  const { moves } = game;
  const { winner, line, draw } = useMemo(() => evaluate(boardOf(game)), [game]);
  const marks = useMemo(() => { const board = boardOf(game); return game.moves.map((cell) => ({ cell, mark: board[cell] })); }, [game]);
  const over = Boolean(winner) || draw, computer = againstComputer(game), waiting = computerToMove(game), score = scoreOf(game);
  const status = statusText(computer, turnOf(game), winner, draw);
  const answer = computer && turnOf(game) === "X" && moves.length ? moves.at(-1) : null;

  const update = (next) => {
    if (next === game) return;
    if (next.moves.length > moves.length) {
      pencilSound(turnOf(game));
      if (evaluate(boardOf(next)).winner) lineSound();
    } else if (moves.length && !next.moves.length) wipeSound();
    setGame(next);
    setResetting(false);
    setSaved(writeStoredString(TTT_KEY, saveText(next)));
  };
  const latest = useRef(update);
  useEffect(() => { latest.current = update; });

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => latest.current(play(game, chooseSquare(game))), ANSWER_DELAY);
    return () => clearTimeout(timer);
  }, [game, waiting]);
  // A round that's just finished: the bus goes by.
  const played = useRef(moves);
  useEffect(() => {
    const now = played.current !== moves;
    played.current = moves;
    if (!over) return undefined;
    const timer = setTimeout(() => { setSettled(moves); if (now) setBus((n) => n + 1); }, now ? LINE_DELAY : 0);
    return () => clearTimeout(timer);
  }, [moves, over]);

  const again = () => update(newRound(game));
  const choose = (opponent) => {
    if (opponent === game.opponent) return;
    keySound();
    onAgainst(opponent);
    update(chooseOpponent(game, opponent));
  };
  const reset = (yes) => {
    if (yes) update(resetScore(game));
    setResetting(false);
    requestAnimationFrame(() => shelterRef.current?.querySelector(yes ? ".st-pane button" : "[data-reset]")?.focus({ preventScroll: true }));
  };
  const narrow = plan.shape !== "wide", total = score.X + score.O + score.draws;
  return (
    <div
      ref={shelterRef} className="st-vera st-shelter" data-shape={plan.shape}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !resetting || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        reset(false);
      }}
    >
      {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
      <Pane plan={plan} part={part} marks={marks} line={line} turn={turnOf(game)} locked={over || waiting} bus={bus} label="Tic-Tac-Toe board" onSquare={(square) => { if (over) { if (settled === moves) again(); } else if (!waiting) update(play(game, square)); }} />
      <p role="status" className="st-shelter-says" style={place(plan.says)}>
        <span className="sr-only">{status}{answer !== null ? `. The computer took ${SQUARE_NAMES[answer].toLowerCase()}` : ""}{over ? ". Press the window to wipe it" : ""}</span>
        <span aria-hidden="true"><Cut>{narrow ? SHORT[status] ?? status : status}</Cut></span>
      </p>
      <div className="st-bench-keys" style={place(plan.wipe)}>
        <button type="button" disabled={!moves.length} data-ready={over || undefined} aria-label={over ? "Wipe the glass for the next round" : "Wipe the glass and start this round again"} onClick={() => { again(); shelterRef.current.querySelector(".st-pane button").focus({ preventScroll: true }); }} className="st-hand st-button">{narrow ? "Wipe" : "Wipe the glass"}</button>
      </div>
      <nav aria-label="Who’s waiting with you">
        {WAITING.map((id, i) => <button key={id} type="button" aria-pressed={game.opponent === id} aria-label={id === "friend" ? "A friend, on this screen" : `The computer, ${NAMES[id].toLowerCase()}`} onClick={() => choose(id)} className="st-hand st-waiting" style={place(plan.panes[i])}><span style={{ height: plan.panes[i].name.h * plan.scale }}><Cut>{NAMES[id]}</Cut></span></button>)}
      </nav>
      {resetting ? null : (
        <dl className="st-shelter-score" style={place(plan.score)}>
          {[[computer ? "You" : "X", score.X], [computer ? (narrow ? "It" : "Computer") : "O", score.O], ["Draws", score.draws]].map(([name, many]) => <div key={name}><dt>{name}</dt><dd>{many}</dd></div>)}
        </dl>
      )}
      {resetting ? <p className="st-shelter-ask" style={place(plan.score)}>Reset this score?</p> : null}
      <div role="group" aria-label="Score" className="st-bench-keys" data-fill style={place(plan.reset)}>
        {resetting ? (
          <>
            <button type="button" onClick={() => reset(true)} className="st-hand st-button">{plan.reset.w < 60 ? "Yes" : "Reset"}</button>
            <button type="button" autoFocus onClick={() => reset(false)} className="st-hand st-button">{plan.reset.w < 60 ? "No" : "Keep"}</button>
          </>
        ) : <button type="button" data-reset disabled={!total} onClick={() => setResetting(true)} className="st-hand st-button" aria-label="Reset score">{plan.reset.w < 60 ? "Reset" : "Reset score"}</button>}
      </div>
      {plan.sign ? <button type="button" aria-label="The number four" onClick={() => setBus((n) => n + 1)} className="st-hand" style={place(plan.sign)} /> : null}
      {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this round lasts only until you leave.</p>}
    </div>
  );
}
