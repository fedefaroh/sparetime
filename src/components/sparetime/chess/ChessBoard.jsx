import { useRef, useState } from "react";
import ChessPiece, { PIECE_NAMES } from "@/components/sparetime/chess/ChessPiece";
import { colorOf, squareName } from "@/lib/chess-logic";

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const describe = (piece) => (piece ? `${colorOf(piece) === "w" ? "white" : "black"} ${PIECE_NAMES[piece.toLowerCase()]}` : "empty");

/**
 * The board from White's side, or Black's when `flipped`. One square is in the tab order at a time and the
 * arrow keys move between them. Like the pieces, its two shades are artwork.
 */
export default function ChessBoard({ board, selected, targets, lastMove, checked, flipped = false, onSquare }) {
  const [focus, setFocus] = useState(52); // e2
  const ref = useRef(null);
  // Turning the board round is reading its squares backwards.
  const turned = (index) => (flipped ? 63 - index : index);

  const onKeyDown = (event) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const row = Math.min(7, Math.max(0, Math.floor(turned(focus) / 8) + step[0]));
    const col = Math.min(7, Math.max(0, (turned(focus) % 8) + step[1]));
    ref.current.children[row * 8 + col].focus();
  };

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Chess board"
      onKeyDown={onKeyDown}
      className="grid w-[min(100%,34rem,calc(100dvh-17rem))] min-w-[16rem] grid-cols-8 border border-[var(--st-border-strong)]"
    >
      {board.map((_, index) => {
        const square = turned(index);
        const piece = board[square];
        const row = Math.floor(index / 8);
        const col = index % 8;
        const light = (row + col) % 2 === 0;
        const target = targets.has(square);
        const moved = lastMove.includes(square);
        const notes = [square === selected && "selected", target && (piece ? "can be taken" : "can move here"), square === checked && "in check", moved && "last move"].filter(Boolean);
        const shade = moved ? (light ? "bg-[#c2c2c2]" : "bg-[#777777]") : light ? "bg-[#ededed]" : "bg-[#a0a0a0]";
        return (
          <button
            key={square}
            type="button"
            tabIndex={square === focus ? 0 : -1}
            aria-label={[squareName(square), describe(piece), ...notes].join(", ")}
            aria-pressed={square === selected}
            onFocus={() => setFocus(square)}
            onClick={() => onSquare(square)}
            className={`st-hand relative flex aspect-square min-w-0 items-center justify-center p-0 text-[#171717] focus-visible:z-10 ${shade}`}
          >
            {col === 0 ? <span aria-hidden="true" className="absolute hidden left-0.5 top-0.5 text-xs leading-none sm:block">{squareName(square)[1]}</span> : null}
            {row === 7 ? <span aria-hidden="true" className="absolute hidden bottom-0.5 right-0.5 text-xs leading-none sm:block">{squareName(square)[0]}</span> : null}
            {piece ? <ChessPiece type={piece.toLowerCase()} color={colorOf(piece)} className="relative h-[88%] w-[88%]" /> : null}
            {square === selected ? <span className="absolute inset-0 border-[3px] border-[#171717]" /> : null}
            {square === checked ? <span className="absolute inset-0 border-[3px] border-[#a3261d]" /> : null}
            {target ? <span className={piece ? "absolute inset-[4%] rounded-full border-[3px] border-[#171717]" : "absolute h-[26%] w-[26%] rounded-full border border-[#f7f7f7] bg-[#171717]"} /> : null}
          </button>
        );
      })}
    </div>
  );
}
