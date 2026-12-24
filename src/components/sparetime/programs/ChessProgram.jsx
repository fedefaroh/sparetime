import { useEffect, useMemo, useRef, useState } from "react";
import ChessBoard from "@/components/sparetime/chess/ChessBoard";
import ChessPiece, { PIECE_NAMES } from "@/components/sparetime/chess/ChessPiece";
import ChessSetup from "@/components/sparetime/chess/ChessSetup";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useChessComputer } from "@/hooks/useChessComputer";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { computerToMove, personSide } from "@/lib/chess-computer";
import {
  CHESS_KEY, PROMOTIONS, colorOf, currentPosition, inCheck, kingSquare, legalMoves, moveText, newGame, outcome, parseChess, play, saveText, undo,
} from "@/lib/chess-logic";
import { readStoredString, writeStoredString } from "@/lib/storage";

const NAMES = { w: "White", b: "Black" };
const DRAWS = {
  stalemate: "Draw by stalemate",
  material: "Draw. Not enough pieces left to win",
  fifty: "Draw. Fifty moves without a capture or pawn move",
  repetition: "Draw. The same position came up three times",
};

function statusText(position, result, check, you) {
  if (you && result?.winner) return `Checkmate. ${result.winner === you ? "You win" : "The computer wins"}`;
  if (you && !result) {
    if (position.turn !== you) return "The computer is thinking";
    return check ? "Your move. You are in check" : "Your move";
  }
  if (result?.winner) return `Checkmate. ${NAMES[result.winner]} wins`;
  if (result) return DRAWS[result.reason];
  return check ? `${NAMES[position.turn]} is in check` : `${NAMES[position.turn]} to move`;
}

/** Chess against the computer or a friend on one device, with every legal-move rule. The game is saved after each move. */
export default function ChessProgram() {
  const closeProgram = useCloseProgram();
  const [game, setGame] = useState(() => parseChess(readStoredString(CHESS_KEY)));
  const [saved, setSaved] = useState(true);
  const [selected, setSelected] = useState(null);
  const [promoting, setPromoting] = useState(null); // the pawn's move, until a piece is chosen
  const [choosing, setChoosing] = useState(() => !game.moves.length && !game.opponent); // the new game choices are open
  const [turnedRound, setTurnedRound] = useState(false);
  const bodyRef = useRef(null);

  const position = currentPosition(game);
  const { moves, result, check } = useMemo(
    () => ({ moves: legalMoves(position), result: outcome(game), check: inCheck(position) }),
    [game, position],
  );
  const you = personSide(game);
  const waiting = computerToMove(game);
  const flipped = (you === "b") !== turnedRound;
  const own = result || waiting ? [] : moves.filter(({ from }) => from === selected);

  const update = (next) => {
    setGame(next);
    setSelected(null);
    setPromoting(null);
    setSaved(writeStoredString(CHESS_KEY, saveText(next)));
  };

  useChessComputer(game, choosing, (move) => {
    const next = play(game, move);
    if (next !== game) update(next);
  });

  const start = (opponent) => {
    update(newGame(opponent));
    setTurnedRound(false);
    setChoosing(false);
  };

  // The choices and the board replace each other, so move keyboard focus along.
  const shownRef = useRef(choosing);
  useEffect(() => {
    if (shownRef.current === choosing) return;
    shownRef.current = choosing;
    bodyRef.current?.querySelector(choosing ? "section button" : '[aria-label="Chess board"] [tabindex="0"]')?.focus({ preventScroll: true });
  }, [choosing]);

  const onSquare = (square) => {
    if (result || waiting) return;
    setPromoting(null);
    const move = own.find(({ to }) => to === square);
    if (move?.promotion) setPromoting(move);
    else if (move) update(play(game, moveText(move)));
    else setSelected(square !== selected && colorOf(position.board[square]) === position.turn ? square : null);
  };

  const last = game.moves.length ? game.positions.at(-2).board : null;
  const lastMove = last ? position.board.flatMap((piece, square) => (piece !== last[square] ? [square] : [])) : [];

  const answer = you && !waiting && !result && game.moves.length ? game.moves.at(-1) : null;

  if (choosing) {
    return (
      <ProgramWindow title="Chess" onClose={closeProgram} desktopWidth="40rem" bodyRef={bodyRef}>
        <div className="flex flex-col items-center">
          <ChessSetup
            last={game.opponent}
            playing={game.moves.length > 0 && !result}
            onStart={start}
            onCancel={game.moves.length || game.opponent ? () => setChoosing(false) : undefined}
          />
        </div>
      </ProgramWindow>
    );
  }

  return (
    <ProgramWindow title="Chess" onClose={closeProgram} desktopWidth="40rem" bodyRef={bodyRef}>
      <div className="flex flex-col items-center gap-4">
        <p role="status" className="text-center font-display text-[1.25rem] leading-tight">
          {statusText(position, result, check, you)}
          {answer ? <span className="sr-only">. The computer moved {answer.slice(0, 2)} to {answer.slice(2, 4)}</span> : null}
        </p>
        <ChessBoard
          board={position.board}
          selected={selected}
          targets={new Set(own.map(({ to }) => to))}
          lastMove={lastMove}
          checked={check ? kingSquare(position, position.turn) : null}
          flipped={flipped}
          onSquare={onSquare}
        />
        <div className="flex min-h-[var(--st-touch)] flex-wrap items-center justify-center gap-2">
          {promoting ? (
            <div role="group" aria-label="Promote the pawn to" className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[15px]">Promote to</span>
              {PROMOTIONS.map((type, index) => (
                <button
                  key={type}
                  type="button"
                  autoFocus={index === 0}
                  aria-label={PIECE_NAMES[type]}
                  onClick={() => update(play(game, moveText({ ...promoting, promotion: type })))}
                  className="st-hand st-button px-1"
                >
                  <ChessPiece type={type} color={position.turn} className="h-9 w-9" />
                </button>
              ))}
            </div>
          ) : (
            <>
              <button type="button" disabled={undo(game) === game} onClick={() => update(undo(game))} className="st-hand st-button">Undo</button>
              <button type="button" onClick={() => setTurnedRound(!turnedRound)} className="st-hand st-button">Turn board</button>
              <button type="button" onClick={() => setChoosing(true)} className="st-hand st-button">New game</button>
            </>
          )}
        </div>
        {saved ? null : <p role="alert" className="text-center text-sm">This game could not be saved on this device. It stays here only while Chess is open.</p>}
      </div>
    </ProgramWindow>
  );
}
