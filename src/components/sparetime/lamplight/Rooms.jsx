import { useRef, useState } from "react";
import { LAMP, NONE, ROOM } from "@/lib/lamplight";

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function LampIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
      <path d="M4 0h4v1h-4zM3 1h1v1h-1zM8 1h1v1h-1zM2 2h8v2h-8zM2 4h1v5h-1zM9 4h1v5h-1zM1 9h10v2h-10zM5 5h1v1h1v1h1v2h-4v-2h1z" />
    </svg>
  );
}

/** Row and column, the way someone would say them. */
export const spotName = (at, size) => `row ${Math.floor(at / size) + 1}, column ${(at % size) + 1}`;

/**
 * A house from above. Press a room for a lamp, again for a mark, again to clear it. With a mouse the
 * other button marks straight away; on a keyboard the arrows move, Space presses and X marks.
 */
export default function Rooms({ house, marks, look, hint, locked, onPress, onMark, label }) {
  const { size, plan } = house;
  const ref = useRef(null);
  const [stop, setStop] = useState(house.rooms[0]);
  const nameOf = (at) => {
    const spot = spotName(at, size);
    if (plan[at] !== ROOM) return `${plan[at] === "#" ? "Wall" : `Wall, ${plan[at]} ${plan[at] === "1" ? "lamp" : "lamps"} beside it${look.done.has(at) ? ", done" : look.over.has(at) ? ", too many" : ""}`}, ${spot}`;
    const state = marks[at] === LAMP ? (look.clashes.has(at) ? "Lamp, shining on another" : "Lamp") : `${look.lit.has(at) ? "Lit" : "Dark"}${marks[at] === NONE ? ", marked for no lamp" : ""}`;
    return `${state}, ${spot}`;
  };
  const onKeyDown = (event, at) => {
    const step = MOVES[event.key];
    if (step) {
      event.preventDefault();
      const [x, y] = [(at % size) + step[0], Math.floor(at / size) + step[1]];
      if (x >= 0 && y >= 0 && x < size && y < size) ref.current.children[y * size + x].focus({ preventScroll: true });
    } else if (event.key.toLowerCase() === "x" && !event.metaKey && !event.ctrlKey) onMark(at);
  };
  return (
    <div ref={ref} role="group" aria-label={label} className="st-house w-full" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`, fontSize: `min(1.75rem, ${52 / size}cqw)` }}>
      {[...plan].map((square, at) => {
        const wall = square !== ROOM;
        return (
          <button
            key={at}
            type="button"
            tabIndex={at === stop ? 0 : -1}
            aria-label={nameOf(at)}
            aria-disabled={wall || locked || undefined}
            onFocus={() => setStop(at)}
            onClick={() => (wall ? null : onPress(at))}
            onContextMenu={(event) => {
              event.preventDefault();
              if (!wall && event.nativeEvent.pointerType !== "touch") onMark(at);
            }}
            onKeyDown={(event) => onKeyDown(event, at)}
            className={`st-room ${wall ? "is-wall" : locked ? "" : "st-hand"} ${look.lit.has(at) ? "is-lit" : ""} ${look.clashes.has(at) ? "is-clash" : ""} ${look.done.has(at) ? "is-done" : ""} ${look.over.has(at) ? "is-over" : ""} ${hint?.squares.includes(at) ? "is-hint" : ""} ${hint && hint.at === at && !hint.squares.includes(at) ? "is-why" : ""}`}
          >
            {wall ? (square === "#" ? null : square) : marks[at] === LAMP ? <LampIcon /> : marks[at] === NONE ? <span className="st-room-mark" /> : null}
          </button>
        );
      })}
    </div>
  );
}
