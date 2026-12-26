import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import SoundSwitch from "@/components/sparetime/game/SoundSwitch";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Board from "@/components/sparetime/tictactoe/Board";
import TicTacToeSetup from "@/components/sparetime/tictactoe/TicTacToeSetup";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useGameSound } from "@/hooks/useGameSound";
import { lineSound, pencilSound, wipeSound } from "@/lib/game-sounds";
import { readStoredString, writeStoredString } from "@/lib/storage";
import {
  LEVELS, SQUARE_NAMES, TTT_KEY, againstComputer, boardOf, chooseOpponent, chooseSquare, computerToMove, evaluate, newGame, newRound, parseGame, play, resetScore, saveText, scoreOf, turnOf,
} from "@/lib/ttt-logic";

const ANSWER_DELAY = 500; // ms: long enough to see your own mark land first
const RESULT_DELAY = 1000; // ms: long enough to see the winning line before the panel

function statusText(computer, turn, winner, draw) {
  if (draw) return "Draw";
  if (computer) {
    if (winner) return winner === "X" ? "You win" : "The computer wins";
    return turn === "X" ? "Your turn" : "The computer is thinking";
  }
  return winner ? `${winner} wins` : `${turn}'s turn`;
}

const never = () => () => {};

/**
 * Tic-Tac-Toe against the computer or a friend on one device. The server can't
 * know the saved game, so the window starts empty and fills in on the device.
 */
export default function TicTacToeProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);

  return (
    <ProgramWindow title="Tic-Tac-Toe" onClose={closeProgram} bodyRef={bodyRef}>
      {onDevice ? <Game bodyRef={bodyRef} /> : null}
    </ProgramWindow>
  );
}

/** The choices, or the board. The round and scores are saved after each move. */
function Game({ bodyRef }) {
  const [game, setGame] = useState(() => parseGame(readStoredString(TTT_KEY)) ?? newGame());
  const [choosing, setChoosing] = useState(() => parseGame(readStoredString(TTT_KEY)) === null);
  const [fresh, setFresh] = useState(choosing); // nothing to go back to yet
  const [saved, setSaved] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [sound, setSound] = useGameSound("tic-tac-toe");
  const [shownResult, setShownResult] = useState(null); // the finished game whose panel is open

  const { moves } = game;
  const board = boardOf(game);
  const { winner, line, draw } = evaluate(board);
  const over = Boolean(winner) || draw;
  const computer = againstComputer(game);
  const waiting = computerToMove(game);
  const score = scoreOf(game);
  const status = statusText(computer, turnOf(game), winner, draw);
  const answer = computer && turnOf(game) === "X" && game.moves.length ? game.moves.at(-1) : null;

  const update = (next) => {
    if (sound && next.moves.length > moves.length) {
      pencilSound(turnOf(game));
      if (evaluate(boardOf(next)).winner) lineSound();
    } else if (sound && moves.length && !next.moves.length) wipeSound();
    setGame(next);
    setResetting(false);
    setSaved(writeStoredString(TTT_KEY, saveText(next)));
  };
  const latest = useRef(update);
  useEffect(() => {
    latest.current = update;
  });

  useEffect(() => {
    if (choosing || !waiting) return undefined;
    const timer = setTimeout(() => latest.current(play(game, chooseSquare(game))), ANSWER_DELAY);
    return () => clearTimeout(timer);
  }, [game, choosing, waiting]);

  useEffect(() => {
    if (choosing || !over) return undefined;
    const timer = setTimeout(() => setShownResult(moves), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [moves, choosing, over]);
  const showResult = over && shownResult === moves;

  // The choices, the board and the panel replace each other, so move keyboard focus along.
  const focusNext = useRef(false);
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    bodyRef.current?.querySelector(choosing ? "section button" : '[aria-label="Tic-Tac-Toe board"] button')?.focus({ preventScroll: true });
  }, [choosing, game, bodyRef]);

  const choose = (open) => {
    focusNext.current = true;
    setChoosing(open);
  };
  const start = (opponent) => {
    update(chooseOpponent(game, opponent));
    setFresh(false);
    choose(false);
  };
  const again = () => {
    focusNext.current = true;
    update(newRound(game));
  };

  if (choosing) {
    return (
      <div className="flex flex-col items-center">
        <TicTacToeSetup
          last={fresh ? null : game.opponent}
          playing={game.moves.length > 0 && !over}
          onStart={start}
          onCancel={fresh ? undefined : () => choose(false)}
        />
      </div>
    );
  }

  const [mine, theirs] = computer ? ["You", "Computer"] : ["X", "O"];
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <p role="status" className={`font-display text-[1.25rem] leading-tight ${showResult ? "opacity-0" : ""}`}>
          {status}
          {answer !== null ? <span className="sr-only">. The computer took {SQUARE_NAMES[answer].toLowerCase()}</span> : null}
        </p>
        <p className="mt-1 text-sm text-[var(--st-ink-soft)]">
          {computer ? `${LEVELS[game.opponent]}: ` : ""}{mine} {score.X} · {theirs} {score.O} · Draws {score.draws}
        </p>
      </div>
      <div className="relative flex w-full justify-center">
        <Board board={board} line={line} locked={over || waiting} onSquare={(square) => (waiting ? null : update(play(game, square)))} />
        {showResult ? (
          <GameOverlay title={status} actions={[{ label: "Next round", onClick: again }, { label: "Change game", onClick: () => choose(true) }]} />
        ) : null}
      </div>
      <div className="flex min-h-[var(--st-touch)] flex-wrap items-center justify-center gap-2">
        {resetting ? (
          <div role="group" aria-label="Reset this score?" className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[15px]">Reset this score?</span>
            <button type="button" autoFocus onClick={() => update(resetScore(game))} className="st-hand st-button">Reset</button>
            <button type="button" onClick={() => setResetting(false)} className="st-hand st-button">Keep</button>
          </div>
        ) : (
          <>
            {showResult ? null : (
              <>
                <button type="button" disabled={!game.moves.length} onClick={again} className="st-hand st-button">New round</button>
                <button type="button" onClick={() => choose(true)} className="st-hand st-button">Change game</button>
              </>
            )}
            <button type="button" disabled={!(score.X + score.O + score.draws)} onClick={() => setResetting(true)} className="st-hand st-button">Reset score</button>
          </>
        )}
      </div>
      <SoundSwitch on={sound} onChange={setSound} />
      {saved ? null : <p role="alert" className="text-center text-sm">This game could not be saved on this device. It stays here only while Tic-Tac-Toe is open.</p>}
    </div>
  );
}
