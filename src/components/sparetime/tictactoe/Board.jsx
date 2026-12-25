import { SQUARE_NAMES } from "@/lib/ttt-logic";

export default function Board({ board, line, locked, onSquare }) {
  return (
    <div
      role="group"
      aria-label="Tic-Tac-Toe board"
      className="grid w-[min(100%,48dvh)] max-w-full grid-cols-3 gap-2 window-wide:w-[min(60cqw,60dvh,22rem)]"
    >
      {board.map((mark, index) => {
        const winning = line?.includes(index);
        return (
          <button
            key={SQUARE_NAMES[index]}
            type="button"
            aria-label={`${SQUARE_NAMES[index]}, ${mark ?? "empty"}${winning ? ", winning square" : ""}`}
            onClick={() => onSquare(index)}
            className={`st-hand flex aspect-square items-center justify-center border text-[2.25rem] leading-none active:opacity-75 sm:text-[3rem] ${
              winning
                ? "border border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-surface)]"
                : `border-[var(--st-border-strong)] bg-[var(--st-surface)] ${locked || mark ? "" : "hover:bg-[var(--st-paper-deep)]"}`
            }`}
          >
            <span className="font-display">{mark}</span>
          </button>
        );
      })}
    </div>
  );
}