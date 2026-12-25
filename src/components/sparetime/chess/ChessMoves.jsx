import { useEffect, useRef } from "react";

const STEPS = [["Back", (at) => at - 1], ["Forward", (at) => at + 1], ["Start", () => 0], ["Latest", (_, last) => last]];

/** Steps back and forward through the game. Under the board on a phone, so both stay in view. */
export function ChessSteps({ last, at, onView }) {
  if (!last) return null;
  return (
    <div role="group" aria-label="Look back through the game" className="order-first grid grid-cols-4 gap-2 min-[900px]:order-last min-[900px]:grid-cols-2">
      {STEPS.map(([name, step]) => {
        const next = step(at, last);
        return <button key={name} type="button" disabled={next === at || next < 0 || next > last} onClick={() => onView(next)} className="st-hand st-button px-1">{name}</button>;
      })}
    </div>
  );
}

/** The moves so far, two to a row. Choosing one shows the board as it was after that move. */
export default function ChessMoves({ names, at, onView }) {
  const listRef = useRef(null);
  const last = names.length;

  // Keep the shown move in sight, without scrolling the window itself.
  useEffect(() => {
    const list = listRef.current;
    const shown = list?.querySelector('[aria-current="true"]');
    if (!shown) {
      if (list) list.scrollTop = 0;
      return;
    }
    const { top, bottom } = shown.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (top < frame.top) list.scrollTop -= frame.top - top;
    else if (bottom > frame.bottom) list.scrollTop += bottom - frame.bottom;
  }, [at, last]);

  if (!last) return null;
  const move = (index) => (
    <button
      type="button"
      aria-current={at === index + 1 ? "true" : undefined}
      aria-label={`Move ${Math.floor(index / 2) + 1}, ${index % 2 ? "Black" : "White"}, ${names[index]}`}
      onClick={() => onView(index + 1)}
      className={`st-hand min-h-[2.25rem] flex-1 rounded-[var(--st-radius)] px-2 text-left ${at === index + 1 ? "bg-[var(--st-selected)] font-semibold text-[var(--st-selected-text)]" : "hover:bg-[var(--st-hover)]"}`}
    >
      {names[index]}
    </button>
  );

  return (
    <section aria-label="Moves">
      <ol ref={listRef} className="max-h-[11.5rem] overflow-y-auto rounded-[var(--st-radius)] border border-[var(--st-line)] p-1 text-[15px]">
        {Array.from({ length: Math.ceil(last / 2) }, (_, row) => (
          <li key={row} className="flex items-center gap-1">
            <span aria-hidden="true" className="w-7 shrink-0 text-right text-sm tabular-nums text-[var(--st-ink-soft)]">{row + 1}.</span>
            {move(row * 2)}
            {row * 2 + 1 < last ? move(row * 2 + 1) : <span className="flex-1" />}
          </li>
        ))}
      </ol>
    </section>
  );
}
