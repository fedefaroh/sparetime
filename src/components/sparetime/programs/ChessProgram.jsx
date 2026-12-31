import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Board from "@/components/sparetime/chess/Board";
import Box from "@/components/sparetime/chess/Box";
import Fire from "@/components/sparetime/chess/Fire";
import Mantel from "@/components/sparetime/chess/Mantel";
import Moves from "@/components/sparetime/chess/Moves";
import { PIECE_NAMES } from "@/components/sparetime/chess/names";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useChessComputer } from "@/hooks/useChessComputer";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMen } from "@/hooks/useMen";
import { computerToMove, personSide } from "@/lib/chess-computer";
import {
  CHESS_KEY, LEVEL_NAMES, PROMOTIONS, captures, currentPosition, inCheck, kingSquare, legalMoves, moveNames, moveText, newGame, other, outcome, parseChess, play, resign, saveText, undo,
} from "@/lib/chess-logic";
import { followMen } from "@/lib/chess-men";
import { CHESS_RECORDS_KEY, addResult, parseRecords, recordLine, recordsText } from "@/lib/chess-records";
import { chessBackSound, chessMoment, chessSound, dealSound } from "@/lib/game-sounds";
import { drawHearth, planHearth } from "@/lib/hearth-room";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};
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

/** A key that covers two places, if it says so, else one. */
const across = (keys, at, span) => (span ? { ...keys[at], w: keys[at + 1].x + keys[at + 1].w - keys[at].x } : keys[at]);

/** The four a pawn can become, on the four keys. */
function Promote({ plan, place, color, onChoose }) {
  const man = useMen(20, plan.scale);
  return <div role="group" aria-label="Promote the pawn to">{PROMOTIONS.map((type, i) => <div key={type} className="st-bench-keys" data-fill style={place(plan.keys[i])}><button type="button" autoFocus={i === 0} aria-label={PIECE_NAMES[type]} onClick={() => onChoose(type)} className="st-hand st-button"><span style={man(type, color)} /></button></div>)}</div>;
}

/**
 * Chess against the computer or a friend on one device, with every legal-move rule, on a table by the fire. The game is saved
 * after each move, and finished games against the computer are counted for each level. The place is in hearth-room.js.
 * The server can't know what is saved, so the board is set out on the device.
 */
export default function ChessProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Chess /> : <div className="st-room-stage" />;
}

function Chess() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [game, setGame] = useState(() => parseChess(readStoredString(CHESS_KEY)));
  const [saved, setSaved] = useState(true);
  const [selected, setSelected] = useState(null);
  const [promoting, setPromoting] = useState(null); // the pawn's move, until a piece is chosen
  const [choosing, setChoosing] = useState(() => !game.moves.length && !game.opponent); // the box is open
  const [turnedRound, setTurnedRound] = useState(false);
  const [records, setRecords] = useState(() => parseRecords(readStoredString(CHESS_RECORDS_KEY)));
  const [viewing, setViewing] = useState(null); // moves played on the board shown, or null for the game as it stands
  const [resigning, setResigning] = useState(false);
  const rootRef = useRef(null), focusNext = useRef(false);
  const planOf = useCallback((w, h) => planHearth(w, h, { choosing }), [choosing]);

  const position = currentPosition(game);
  const { moves, result, check } = useMemo(() => ({ moves: legalMoves(position), result: outcome(game), check: inCheck(position) }), [game, position]);
  const walk = useMemo(() => followMen(game.positions), [game]);
  const you = personSide(game), waiting = computerToMove(game), flipped = (you === "b") !== turnedRound;
  const at = viewing ?? game.moves.length, looking = at !== game.moves.length, mine = result || waiting || looking ? null : position.turn;
  const movesFrom = (square) => (mine ? [...new Set(moves.filter(({ from }) => from === square).map(({ to }) => to))] : []);

  const update = (next) => {
    setGame(next);
    setSelected(null);
    setPromoting(null);
    setViewing(null);
    setResigning(false);
    const ended = outcome(next) && !result;
    if (next.moves.length > game.moves.length) chessSound(chessMoment(next.positions, { check: inCheck(currentPosition(next)), over: Boolean(ended) }));
    else if (next.moves.length && next.moves.length < game.moves.length) chessBackSound();
    let kept = writeStoredString(CHESS_KEY, saveText(next));
    if (ended && next.opponent) {
      const counted = addResult(records, next);
      setRecords(counted);
      kept = writeStoredString(CHESS_RECORDS_KEY, recordsText(counted)) && kept;
    }
    setSaved(kept);
  };

  useChessComputer(game, choosing, (move) => {
    const next = play(game, move);
    if (next !== game) update(next);
  });

  // The box and the board replace each other, so move keyboard focus along.
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    rootRef.current?.querySelector(choosing ? "[data-first]" : '[data-chess-board] [tabindex="0"]')?.focus({ preventScroll: true });
  }, [choosing, promoting, resigning, game]);

  const choose = (open) => { focusNext.current = true; setChoosing(open); };
  const start = (opponent) => { dealSound(); update(newGame(opponent)); setTurnedRound(false); choose(false); };
  const view = (count) => { setSelected(null); setPromoting(null); setResigning(false); setViewing(count === game.moves.length ? null : count); };
  const goTo = (from, to) => {
    const move = moves.find((one) => one.from === from && one.to === to);
    if (move.promotion) { setSelected(from); setPromoting(move); }
    else update(play(game, moveText(move)));
  };

  const { names, held } = useMemo(() => ({ names: moveNames(game), held: captures(game, at) }), [game, at]);
  const shown = game.positions[at], before = at ? game.positions[at - 1].board : null, shownCheck = inCheck(shown);
  const lastMove = before ? shown.board.flatMap((piece, square) => (piece !== before[square] ? [square] : [])) : [];
  const answer = you && !waiting && !result && game.moves.length ? names.at(-1) : null;
  const [title, how] = result ? resultText(result, you, game.moves.length) : [turnText(position, check, you), null];
  const level = game.opponent ? `${LEVEL_NAMES[game.opponent.level]} computer` : "Two players, one board";
  const [says, more] = promoting ? ["Promote the pawn", "To which piece?"] : resigning ? [you ? "Resign?" : `Resign as ${NAMES[position.turn]}?`, you ? "It counts as a loss." : "The game ends here."]
    : looking ? ["Looking back", at ? `Move ${Math.ceil(at / 2)}, ${NAMES[at % 2 ? "w" : "b"]}: ${names[at - 1]}` : "The start of the game"]
    : [title, how ? [how, game.opponent ? recordLine(records, game.opponent.level) : null].filter(Boolean).join(". ") : answer ? `The computer played ${answer}` : level];
  const sides = you ? { [you]: "You", [other(you)]: "Computer" } : NAMES, canUndo = undo(game) !== game;

  return (
    <Room programId="chess" title="Chess" planOf={planOf} draw={drawHearth} foot={false} onStep={() => (choosing && (game.moves.length || game.opponent) ? () => choose(false) : null)} onClose={closeProgram}>
      {({ plan, place }) => {
        const wide = plan.shape === "wide", again = () => start(game.opponent && { ...game.opponent, side: other(game.opponent.side) });
        const keys = resigning ? [{ label: "Resign", span: !wide, onPress: () => { focusNext.current = true; update(resign(game, you ?? position.turn)); } }, wide ? { label: "Keep playing", onPress: () => { focusNext.current = true; setResigning(false); } } : null, wide ? null : { label: "Keep playing", span: true, onPress: () => { focusNext.current = true; setResigning(false); } }, null] : [
          { label: "Undo", off: !canUndo, onPress: () => update(undo(game)) },
          { label: wide ? "Turn board" : "Turn", name: "Turn board", onPress: () => setTurnedRound(!turnedRound) },
          result ? { label: wide ? "Play again" : "Again", name: "Play again", ready: true, onPress: again } : { label: "Resign", off: !game.moves.length, onPress: () => { focusNext.current = false; setResigning(true); setSelected(null); setViewing(null); } },
          { label: wide ? "New game" : "New", name: "New game", onPress: () => choose(true) },
        ];
        return (
          <div ref={rootRef} className="st-vera st-hearth" data-shape={plan.shape}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
            {choosing ? <Box plan={plan} place={place} last={game.opponent} playing={game.moves.length > 0 && !result} records={records} onStart={start} onCancel={game.moves.length || game.opponent ? () => choose(false) : null} /> : (
              <>
                <Board plan={plan} place={place} board={shown.board} men={walk[at]} mine={mine} selected={selected} onSelect={(square) => { setPromoting(null); setResigning(false); setSelected(square); }} movesFrom={movesFrom} onMove={goTo} lastMove={lastMove} checked={shownCheck ? kingSquare(shown, shown.turn) : null} flipped={flipped} label={looking ? "Chess board, looking back" : "Chess board"} setting={!game.moves.length} />
                <Mantel plan={plan} place={place} {...held} names={sides} />
                <div className="st-hearth-says" style={place(plan.says)}>
                  <p role="status">{says}</p>
                  {more ? <p>{more}</p> : null}
                </div>
                <Moves plan={plan} place={place} names={names} at={at} onView={view} />
                {promoting ? <Promote plan={plan} place={place} color={position.turn} onChoose={(type) => { focusNext.current = true; update(play(game, moveText({ ...promoting, promotion: type }))); }} /> : keys.map((key, i) => (key ? (
                  <div key={i} className="st-bench-keys" data-fill style={place(across(plan.keys, i, key.span))}>
                    <button type="button" aria-label={key.name} data-ready={key.ready ? "" : undefined} aria-disabled={key.off || undefined} onClick={() => (key.off ? null : key.onPress())} className="st-hand st-button">{key.label}</button>
                  </div>
                ) : null))}
              </>
            )}
            {plan.fire ? <Fire key={`${plan.fire.w} ${plan.fire.h}`} plan={plan} place={place} still={reduceMotion} /> : null}
            {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
          </div>
        );
      }}
    </Room>
  );
}
