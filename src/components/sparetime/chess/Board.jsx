import { useRef, useState } from "react";
import { PIECE_NAMES } from "@/components/sparetime/chess/names";
import { useMen } from "@/hooks/useMen";
import { colorOf, squareName } from "@/lib/chess-logic";

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const STILL = 6; // px a press may wander before it's a drag
const describe = (piece) => (piece ? `${colorOf(piece) === "w" ? "white" : "black"} ${PIECE_NAMES[piece.toLowerCase()]}` : "empty");

/**
 * The men on the board, from White's side or Black's when `flipped`. `men` says which man is on each square, so one keeps
 * being itself and slides to where it goes next. Press a man and then a square, or drag it: `mine` is the side whose men can be
 * moved, `movesFrom(square)` where one may go, and `onMove(from, to)` puts it there. One stop for Tab, and the arrow keys move around.
 */
export default function Board({ plan, place, board, men, mine, selected, onSelect, movesFrom, onMove, lastMove, checked, flipped = false, label, setting }) {
  const [focus, setFocus] = useState(52); // e2
  const [held, setHeld] = useState(null); // the square of the man in the hand
  const [over, setOver] = useState(null);
  const [no, setNo] = useState({ square: null, times: 0 });
  const ref = useRef(null), drag = useRef(null), dragged = useRef(false);
  const { sq, scale } = plan, side = sq * scale, man = useMen(sq, scale);
  const turned = (index) => (flipped ? 63 - index : index); // turning the board round is reading its squares backwards
  const from = held ?? selected, targets = new Set(from === null ? [] : movesFrom(from)), last = lastMove.at(-1);

  const onKeyDown = (event) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const row = Math.min(7, Math.max(0, Math.floor(turned(focus) / 8) + step[0])), col = Math.min(7, Math.max(0, (turned(focus) % 8) + step[1]));
    ref.current.querySelector(`[data-square="${turned(row * 8 + col)}"]`).focus();
  };
  const squareAt = ({ clientX, clientY }) => {
    const box = ref.current.getBoundingClientRect(), col = Math.floor(((clientX - box.left) / box.width) * 8), row = Math.floor(((clientY - box.top) / box.height) * 8);
    return col < 0 || row < 0 || col > 7 || row > 7 ? null : turned(row * 8 + col);
  };
  const isMine = (square) => Boolean(mine) && colorOf(board[square]) === mine;
  const down = (event, square) => {
    if (event.button || !isMine(square) || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, square, x: event.clientX, y: event.clientY, moving: false };
  };
  const move = (event) => {
    const now = drag.current;
    if (!now || now.pointer !== event.pointerId) return;
    const [dx, dy] = [event.clientX - now.x, event.clientY - now.y];
    if (!now.moving && Math.hypot(dx, dy) < STILL) return;
    if (!now.moving) { now.moving = true; setHeld(now.square); }
    ref.current.style.setProperty("--dx", `${dx}px`);
    ref.current.style.setProperty("--dy", `${dy}px`);
    setOver(squareAt(event));
  };
  const shake = (square) => setNo(({ times }) => ({ square, times: times + 1 }));
  const letGo = (event, drop) => {
    const now = drag.current;
    if (!now || now.pointer !== event.pointerId) return;
    drag.current = null;
    if (!now.moving) return;
    dragged.current = true; // the click that follows isn't a press
    setTimeout(() => { dragged.current = false; });
    setHeld(null);
    setOver(null);
    const to = drop ? squareAt(event) : null;
    if (to === null || to === now.square) return;
    if (movesFrom(now.square).includes(to)) onMove(now.square, to);
    else { onSelect(null); shake(now.square); }
  };
  const press = (square) => {
    if (dragged.current) return;
    if (selected !== null && movesFrom(selected).includes(square)) onMove(selected, square);
    else if (isMine(square) && !movesFrom(square).length) { onSelect(null); shake(square); }
    else onSelect(isMine(square) && square !== selected ? square : null);
  };

  return (
    <div ref={ref} role="group" aria-label={label} data-chess-board="" className="st-hearth-board" data-setting={setting || undefined} onKeyDown={onKeyDown} style={place(plan.board)}>
      {board.map((_, index) => {
        const square = turned(index), piece = board[square], row = Math.floor(index / 8), col = index % 8, can = targets.has(square), moved = lastMove.includes(square);
        const notes = [square === selected && "selected", can && (piece ? "can be taken" : "can move here"), square === checked && "in check", moved && "last move"].filter(Boolean);
        return (
          <button
            key={square}
            type="button"
            data-square={square}
            tabIndex={square === focus ? 0 : -1}
            aria-label={[squareName(square), describe(piece), ...notes].join(", ")}
            aria-pressed={square === selected}
            data-moved={moved || undefined}
            data-check={square === checked || undefined}
            data-can={can ? (piece ? "take" : "go") : undefined}
            data-over={(can && square === over) || undefined}
            data-dark={(row + col) % 2 === 1 || undefined}
            onFocus={() => setFocus(square)}
            onClick={() => press(square)}
            onPointerDown={(event) => down(event, square)}
            onPointerMove={move}
            onPointerUp={(event) => letGo(event, true)}
            onPointerCancel={(event) => letGo(event, false)}
            className={`st-hand ${isMine(square) ? "is-mine" : ""}`}
            style={{ left: col * side, top: row * side, width: side, height: side }}
          >
            {plan.shape === "wide" && col === 0 ? <small aria-hidden="true">{squareName(square)[1]}</small> : null}
            {plan.shape === "wide" && row === 7 ? <small aria-hidden="true" data-file="">{squareName(square)[0]}</small> : null}
          </button>
        );
      })}
      {men.map((id, square) => ({ id, square })).filter(({ id }) => id !== null).sort((a, b) => a.id - b.id).map(({ id, square }) => {
        const piece = board[square], at = turned(square), state = square === held ? "is-held" : square === selected ? "is-picked" : square === last || lastMove.includes(square) ? "is-last" : "";
        return <span key={id} aria-hidden="true" className={`st-hearth-man ${state}`} data-no={no.square === square ? (no.times % 2 ? "a" : "b") : undefined} style={{ ...man(piece.toLowerCase(), colorOf(piece)), "--x": `${(at % 8) * side}px`, "--y": `${Math.floor(at / 8) * side}px`, "--turn": (at % 8) + (at > 31 ? 0 : 8) }} />;
      })}
    </div>
  );
}
