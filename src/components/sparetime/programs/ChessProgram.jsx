import { useMemo, useState } from "react";
import ChessBoard from "@/components/sparetime/chess/ChessBoard";
import ChessPiece, { PIECE_NAMES } from "@/components/sparetime/chess/ChessPiece";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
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

function statusText(position, result, check) {
  if (result?.winner) return `Checkmate. ${NAMES[result.winner]} wins`;
  if (result) return DRAWS[result.reason];
  return check ? `${NAMES[position.turn]} is in check` : `${NAMES[position.turn]} to move`;
}

/** Chess for two people on one device, with every legal-move rule. The game is saved after each move. */
export default function ChessProgram() {
  const closeProgram = useCloseProgram();
  const [game, setGame] = useState(() => parseChess(readStoredString(CHESS_KEY)));
  const [saved, setSaved] = useState(true);
  const [selected, setSelected] = useState(null);
  const [promoting, setPromoting] = useState(null); // the pawn's move, until a piece is chosen
  const [confirming, setConfirming] = useState(false);

  const position = currentPosition(game);
  const { moves, result, check } = useMemo(
    () => ({ moves: legalMoves(position), result: outcome(game), check: inCheck(position) }),
    [game, position],
  );
  const own = result ? [] : moves.filter(({ from }) => from === selected);

  const update = (next) => {
    setGame(next);
    setSelected(null);
    setPromoting(null);
    setConfirming(false);
    setSaved(writeStoredString(CHESS_KEY, saveText(next)));
  };

  const onSquare = (square) => {
    if (result) return;
    setPromoting(null);
    setConfirming(false);
    const move = own.find(({ to }) => to === square);
    if (move?.promotion) setPromoting(move);
    else if (move) update(play(game, moveText(move)));
    else setSelected(square !== selected && colorOf(position.board[square]) === position.turn ? square : null);
  };

  const last = game.moves.length ? game.positions.at(-2).board : null;
  const lastMove = last ? position.board.flatMap((piece, square) => (piece !== last[square] ? [square] : [])) : [];

  return (
    <ProgramWindow title="Chess" onClose={closeProgram} desktopWidth="40rem">
      <div className="flex flex-col items-center gap-4">
        <p role="status" className="text-center font-display text-[1.25rem] leading-tight">{statusText(position, result, check)}</p>
        <ChessBoard
          board={position.board}
          selected={selected}
          targets={new Set(own.map(({ to }) => to))}
          lastMove={lastMove}
          checked={check ? kingSquare(position, position.turn) : null}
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
          ) : confirming ? (
            <div role="alertdialog" aria-label="Confirm new game" className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[15px]">End this game and start again?</span>
              <button type="button" onClick={() => update(newGame())} className="st-hand st-button">New game</button>
              <button type="button" autoFocus onClick={() => setConfirming(false)} className="st-hand st-button">Keep playing</button>
            </div>
          ) : (
            <>
              <button type="button" disabled={!game.moves.length} onClick={() => update(undo(game))} className="st-hand st-button">Undo</button>
              <button type="button" disabled={!game.moves.length} onClick={() => (result ? update(newGame()) : setConfirming(true))} className="st-hand st-button">New game</button>
            </>
          )}
        </div>
        {saved ? null : <p role="alert" className="text-center text-sm">This game could not be saved on this device. It stays here only while Chess is open.</p>}
      </div>
    </ProgramWindow>
  );
}
