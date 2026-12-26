import { useEffect, useMemo, useRef, useState } from "react";
import ChessBoard from "@/components/sparetime/chess/ChessBoard";
import ChessCaptures from "@/components/sparetime/chess/ChessCaptures";
import ChessMoves, { ChessSteps } from "@/components/sparetime/chess/ChessMoves";
import ChessPiece, { PIECE_NAMES } from "@/components/sparetime/chess/ChessPiece";
import ChessSetup from "@/components/sparetime/chess/ChessSetup";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import SoundSwitch from "@/components/sparetime/game/SoundSwitch";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useChessComputer } from "@/hooks/useChessComputer";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useGameSound } from "@/hooks/useGameSound";
import { computerToMove, personSide } from "@/lib/chess-computer";
import {
  CHESS_KEY, LEVEL_NAMES, PROMOTIONS, captures, colorOf, currentPosition, inCheck, kingSquare, legalMoves, moveNames, moveText, newGame, other, outcome, parseChess, play, resign, saveText, undo,
} from "@/lib/chess-logic";
import { CHESS_RECORDS_KEY, addResult, parseRecords, recordLine, recordsText } from "@/lib/chess-records";
import { chessBackSound, chessMoment, chessSound } from "@/lib/game-sounds";
import { readStoredString, writeStoredString } from "@/lib/storage";

const RESULT_DELAY = 1000; // ms: long enough to see the last move before the panel
const NAMES = { w: "White", b: "Black" };
const DRAWS = {
  stalemate: "Stalemate: no legal move left",
  material: "Not enough pieces left to win",
  fifty: "Fifty moves without a capture or pawn move",
  repetition: "The same position came up three times",
};

/** Who won, and how, for the line above the board and the results panel. */
function resultText({ reason, winner }, you, moves) {
  if (!winner) return ["Draw", DRAWS[reason]];
  const title = you ? (winner === you ? "You win" : "The computer wins") : `${NAMES[winner]} wins`;
  if (reason === "resigned") return [title, you ? "You resigned" : `${NAMES[other(winner)]} resigned`];
  return [title, `Checkmate in ${Math.ceil(moves / 2)} moves`];
}

function turnText(position, check, you) {
  if (you) {
    if (position.turn !== you) return "The computer is thinking";
    return check ? "Your move. You are in check" : "Your move";
  }
  return check ? `${NAMES[position.turn]} is in check` : `${NAMES[position.turn]} to move`;
}

/**
 * Chess against the computer or a friend on one device, with every legal-move rule. The game is saved
 * after each move, and finished games against the computer are counted for each level.
 */
export default function ChessProgram() {
  const closeProgram = useCloseProgram();
  const [game, setGame] = useState(() => parseChess(readStoredString(CHESS_KEY)));
  const [saved, setSaved] = useState(true);
  const [selected, setSelected] = useState(null);
  const [promoting, setPromoting] = useState(null); // the pawn's move, until a piece is chosen
  const [choosing, setChoosing] = useState(() => !game.moves.length && !game.opponent); // the new game choices are open
  const [turnedRound, setTurnedRound] = useState(false);
  const [records, setRecords] = useState(() => parseRecords(readStoredString(CHESS_RECORDS_KEY)));
  const [viewing, setViewing] = useState(null); // moves played on the board shown, or null for the game as it stands
  const [resigning, setResigning] = useState(false);
  const [ending, setEnding] = useState(null); // null, "soon" while the last move shows, then "shown"
  const [sound, setSound] = useGameSound("chess");
  const bodyRef = useRef(null);

  const position = currentPosition(game);
  const { moves, result, check } = useMemo(
    () => ({ moves: legalMoves(position), result: outcome(game), check: inCheck(position) }),
    [game, position],
  );
  const you = personSide(game);
  const waiting = computerToMove(game);
  const flipped = (you === "b") !== turnedRound;
  const at = viewing ?? game.moves.length;
  const looking = at !== game.moves.length;
  const own = result || waiting || looking ? [] : moves.filter(({ from }) => from === selected);

  const update = (next) => {
    setGame(next);
    setSelected(null);
    setPromoting(null);
    setViewing(null);
    setResigning(false);
    const ended = outcome(next) && !result;
    setEnding(ended ? "soon" : null);
    if (sound && next.moves.length > game.moves.length) chessSound(chessMoment(next.positions, { check: inCheck(currentPosition(next)), over: Boolean(ended) }));
    else if (sound && next.moves.length && next.moves.length < game.moves.length) chessBackSound();
    let kept = writeStoredString(CHESS_KEY, saveText(next));
    if (ended && next.opponent) {
      const counted = addResult(records, next);
      setRecords(counted);
      kept = writeStoredString(CHESS_RECORDS_KEY, recordsText(counted)) && kept;
    }
    setSaved(kept);
  };

  useEffect(() => {
    if (ending !== "soon") return undefined;
    const timer = setTimeout(() => setEnding("shown"), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [ending]);

  useChessComputer(game, choosing, (move) => {
    const next = play(game, move);
    if (next !== game) update(next);
  });

  // The choices, the board and the panel replace each other, so move keyboard focus along.
  const focusNext = useRef(false);
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    bodyRef.current?.querySelector(choosing ? "section button" : '[data-chess-board] [tabindex="0"]')?.focus({ preventScroll: true });
  }, [choosing, ending, game]);

  const choose = (open) => {
    focusNext.current = true;
    setChoosing(open);
  };
  const start = (opponent) => {
    update(newGame(opponent));
    setTurnedRound(false);
    setEnding(null);
    choose(false);
  };
  const lookAtBoard = () => {
    focusNext.current = true;
    setEnding(null);
  };
  const view = (count) => {
    setSelected(null);
    setPromoting(null);
    setViewing(count === game.moves.length ? null : count);
  };

  const onSquare = (square) => {
    if (result || waiting || looking) return;
    setPromoting(null);
    const move = own.find(({ to }) => to === square);
    if (move?.promotion) setPromoting(move);
    else if (move) update(play(game, moveText(move)));
    else setSelected(square !== selected && colorOf(position.board[square]) === position.turn ? square : null);
  };

  const { names, held } = useMemo(() => ({ names: moveNames(game), held: captures(game, at) }), [game, at]);
  const shown = game.positions[at];
  const before = at ? game.positions[at - 1].board : null;
  const lastMove = before ? shown.board.flatMap((piece, square) => (piece !== before[square] ? [square] : [])) : [];
  const shownCheck = inCheck(shown);
  const answer = you && !waiting && !result && game.moves.length ? names.at(-1) : null;
  const [title, how] = result ? resultText(result, you, game.moves.length) : [turnText(position, check, you), null];
  const status = looking ? (at ? `After move ${Math.ceil(at / 2)}, ${NAMES[at % 2 ? "w" : "b"]}: ${names[at - 1]}` : "The start of the game") : title;

  if (choosing) {
    return (
      <ProgramWindow title="Chess" onClose={closeProgram} bodyRef={bodyRef}>
        <div className="flex flex-col items-center">
          <ChessSetup
            last={game.opponent}
            playing={game.moves.length > 0 && !result}
            records={records}
            onStart={start}
            onCancel={game.moves.length || game.opponent ? () => choose(false) : undefined}
          />
        </div>
      </ProgramWindow>
    );
  }

  const sides = you ? { [you]: "You", [other(you)]: "Computer" } : NAMES;
  return (
    <ProgramWindow title="Chess" onClose={closeProgram} bodyRef={bodyRef}>
      <div className="flex flex-col items-center justify-center gap-5 min-[900px]:flex-row min-[900px]:items-start">
        <div className="min-w-0 space-y-3" style={{ width: "min(100%, max(16rem, min(44rem, calc(100dvh - 14.5rem))))" }}>
          <p role="status" className={`text-center font-display text-[1.25rem] leading-tight ${ending === "shown" ? "opacity-0" : ""}`}>
            {status}
            {how && !looking ? <span className="block font-sans text-sm font-normal text-[var(--st-ink-soft)]">{how}</span> : null}
            {answer && !looking ? <span className="sr-only">. The computer played {answer}</span> : null}
          </p>
          <div data-chess-board className="relative">
            <ChessBoard
              board={shown.board}
              selected={selected}
              targets={new Set(own.map(({ to }) => to))}
              lastMove={lastMove}
              checked={shownCheck ? kingSquare(shown, shown.turn) : null}
              flipped={flipped}
              label={looking ? "Chess board, looking back" : "Chess board"}
              onSquare={onSquare}
            />
            {result && ending === "shown" ? (
              <GameOverlay
                title={title}
                actions={[
                  { label: "Play again", onClick: () => start(game.opponent && { ...game.opponent, side: other(game.opponent.side) }) },
                  { label: "See the board", onClick: lookAtBoard },
                  { label: "Change game", onClick: () => { setEnding(null); choose(true); } },
                ]}
              >
                <p className="text-[15px]">{how}</p>
                {game.opponent ? <p className="text-[15px]">{recordLine(records, game.opponent.level)}</p> : null}
              </GameOverlay>
            ) : null}
          </div>
        </div>
        <div className="flex w-full max-w-[44rem] shrink-0 flex-col gap-4 min-[900px]:w-52">
          {game.opponent ? <p className="text-sm text-[var(--st-ink-soft)]">{LEVEL_NAMES[game.opponent.level]} computer</p> : null}
          <ChessCaptures {...held} names={sides} />
          <div className="flex min-h-[var(--st-touch)] flex-wrap items-center gap-2">
            {promoting ? (
              <div role="group" aria-label="Promote the pawn to" className="flex flex-wrap items-center gap-2">
                <span className="w-full text-[15px]">Promote to</span>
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
            ) : resigning ? (
              <div role="group" aria-label="Resign this game?" className="flex flex-wrap items-center gap-2">
                <span className="w-full text-[15px]">{you ? "Resign? It counts as a loss." : `Resign as ${NAMES[position.turn]}?`}</span>
                <button type="button" autoFocus onClick={() => update(resign(game, you ?? position.turn))} className="st-hand st-button">Resign</button>
                <button type="button" onClick={() => setResigning(false)} className="st-hand st-button">Keep playing</button>
              </div>
            ) : (
              <>
                <button type="button" disabled={undo(game) === game} onClick={() => update(undo(game))} className="st-hand st-button">Undo</button>
                <button type="button" onClick={() => setTurnedRound(!turnedRound)} className="st-hand st-button">Turn board</button>
                <button type="button" disabled={Boolean(result) || !game.moves.length} onClick={() => setResigning(true)} className="st-hand st-button">Resign</button>
                <button type="button" onClick={() => choose(true)} className="st-hand st-button">New game</button>
              </>
            )}
          </div>
          <ChessMoves names={names} at={at} onView={view} />
          <ChessSteps last={names.length} at={at} onView={view} />
          <SoundSwitch on={sound} onChange={setSound} className="-ml-2.5 self-start min-[900px]:order-last" />
          {saved ? null : <p role="alert" className="text-sm">This game could not be saved on this device. It stays here only while Chess is open.</p>}
        </div>
      </div>
    </ProgramWindow>
  );
}
